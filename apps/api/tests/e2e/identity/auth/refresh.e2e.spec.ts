import type { INestApplication } from '@nestjs/common'
import type { JwtService } from '@nestjs/jwt'
import request from 'supertest'
import type { App } from 'supertest/types'
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  test,
  vi,
} from 'vitest'
import { authResponseSchema, errorResponseSchema } from '@atrium/shared'
import { generateToken } from '@shared/utils'
import {
  createTestApp,
  resetFakeRateLimits,
} from '@tests/support/app/create-test-app'
import { db, fakePrisma, resetFakePrisma } from '@tests/support/fake-prisma'
import {
  CLEARED_COOKIE_PATTERN,
  findRefreshCookie,
  logInUser,
  readRefreshToken,
  refreshWith,
  REGISTRATION,
  registerUser,
} from '@tests/support/http/auth'
import { errorCodeOf } from '@tests/support/http/error-code'
import { ME_PATH, REGISTER_PATH } from '@tests/support/paths/auth'
import { banUser, refreshTokenOf, setRotatedAgo } from '@tests/support/seed/users'

const REFRESH_TOKEN_LIFETIME_MS = 30 * 24 * 60 * 60 * 1000

const CLOCK_TOLERANCE_MS = 60_000

const BEYOND_REUSE_WINDOW_MS = 11_000

const WITHIN_REUSE_WINDOW_MS = 9_000

const SECOND_USER_EMAIL = 'grace@example.com'

let app: INestApplication
let jwtService: JwtService
let server: App

beforeAll(async () => {
  ;({ app, jwtService, server } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(() => {
  resetFakePrisma()
  resetFakeRateLimits()
})

afterEach(() => vi.useRealTimers())

describe('POST /api/v1/auth/refresh', () => {
  async function startSession() {
    const response = await registerUser(server)

    return readRefreshToken(response)
  }

  function allTokens() {
    return db.refreshTokens
  }

  function countSessions() {
    return new Set(allTokens().map(({ sessionId }) => sessionId)).size
  }

  test('answers 200 with a new access token, the user and a new cookie', async () => {
    const token = await startSession()

    const response = await refreshWith(server, token)

    const { accessToken, user } = authResponseSchema.parse(response.body)
    const cookie = findRefreshCookie(response)
    const me = await request(server)
      .get(ME_PATH)
      .set('Authorization', `Bearer ${accessToken}`)

    expect(response.status).toBe(200)
    expect(user).toMatchObject({
      email: REGISTRATION.email,
      name: REGISTRATION.name,
    })
    expect(Object.keys(response.body).sort()).toEqual(['accessToken', 'user'])
    expect(readRefreshToken(response)).not.toBe(token)
    expect(cookie).toContain('HttpOnly')
    expect(cookie).toContain('SameSite=Strict')
    expect(cookie).toContain('Path=/api/v1/auth')
    expect(cookie).toContain('Max-Age=2592000')
    expect(me.status).toBe(200)
    expect(me.body.user).toEqual(user)
  })

  test('signs the id of the same session into the new access token', async () => {
    const token = await startSession()

    const response = await refreshWith(server, token)

    const payload = await jwtService.verifyAsync<{ sid: string }>(
      response.body.accessToken,
    )

    expect(payload.sid).toBe(refreshTokenOf(token)?.sessionId)
  })

  test('rotates the token: marks it and issues a successor in the same session', async () => {
    const token = await startSession()

    const response = await refreshWith(server, token)

    const successorToken = readRefreshToken(response)
    const previous = refreshTokenOf(token)
    const successor = refreshTokenOf(successorToken)
    const expiresIn = (successor?.expiresAt.getTime() ?? 0) - Date.now()

    expect(previous?.rotatedAt).toBeInstanceOf(Date)
    expect(successor?.rotatedAt).toBeNull()
    expect(successor?.sessionId).toBe(previous?.sessionId)
    expect(successor?.userId).toBe(previous?.userId)
    expect(Math.abs(expiresIn - REFRESH_TOKEN_LIFETIME_MS)).toBeLessThan(
      CLOCK_TOLERANCE_MS,
    )
    expect(response.text).not.toContain(successorToken)
  })

  test('keeps rotating along the chain', async () => {
    const token = await startSession()

    const second = await refreshWith(server, token)
    const third = await refreshWith(server, readRefreshToken(second))

    expect(third.status).toBe(200)
    expect(allTokens()).toHaveLength(3)
    expect(countSessions()).toBe(1)
  })

  test('issues another successor for a replay within 10 seconds and keeps the session', async () => {
    const token = await startSession()
    const first = await refreshWith(server, token)
    setRotatedAgo(token, WITHIN_REUSE_WINDOW_MS)

    const replay = await refreshWith(server, token)

    const afterReplay = await refreshWith(server, readRefreshToken(first))

    expect(replay.status).toBe(200)
    expect(authResponseSchema.safeParse(replay.body).success).toBe(true)
    expect(readRefreshToken(replay)).not.toBe(readRefreshToken(first))
    expect(allTokens()).toHaveLength(4)
    expect(countSessions()).toBe(1)
    expect(afterReplay.status).toBe(200)
  })

  test('treats a token another refresh claims after it was read as rotated just now', async () => {
    const token = await startSession()
    fakePrisma.refreshToken.updateMany.mockResolvedValueOnce({ count: 0 })

    const response = await refreshWith(server, token)

    expect(response.status).toBe(200)
    expect(authResponseSchema.safeParse(response.body).success).toBe(true)
    expect(readRefreshToken(response)).not.toBe(token)
    expect(allTokens()).toHaveLength(2)
    expect(countSessions()).toBe(1)
  })

  test('keeps both successors of a replay valid', async () => {
    const token = await startSession()
    const first = await refreshWith(server, token)
    const replay = await refreshWith(server, token)

    const withFirst = await refreshWith(server, readRefreshToken(first))
    const withReplay = await refreshWith(server, readRefreshToken(replay))

    expect(withFirst.status).toBe(200)
    expect(withReplay.status).toBe(200)
  })

  test('answers 401 for a replay after 10 seconds and deletes every session of the user', async () => {
    const token = await startSession()
    await logInUser(server)
    const first = await refreshWith(server, token)
    setRotatedAgo(token, BEYOND_REUSE_WINDOW_MS)

    const replay = await refreshWith(server, token)

    const withSuccessor = await refreshWith(server, readRefreshToken(first))

    expect(replay.status).toBe(401)
    expect(errorCodeOf(replay)).toBe('UNAUTHORIZED')
    expect(allTokens()).toHaveLength(0)
    expect(withSuccessor.status).toBe(401)
  })

  test('leaves the sessions of other users alone when a token is replayed', async () => {
    const token = await startSession()
    const other = await request(server)
      .post(REGISTER_PATH)
      .send({ ...REGISTRATION, email: SECOND_USER_EMAIL })
    await refreshWith(server, token)
    setRotatedAgo(token, BEYOND_REUSE_WINDOW_MS)

    await refreshWith(server, token)

    const rows = allTokens()

    expect(rows).toHaveLength(1)
    expect(rows[0]?.userId).toBe(other.body.user.id)
  })

  test('clears the cookie when it answers 401', async () => {
    const response = await refreshWith(server, 'garbage')

    const cookie = findRefreshCookie(response)

    expect(cookie).toMatch(CLEARED_COOKIE_PATTERN)
    expect(cookie).toContain('Path=/api/v1/auth')
    expect(cookie).toContain('Expires=Thu, 01 Jan 1970')
  })

  test('answers 500 without the cause and keeps the cookie when the database fails', async () => {
    const token = await startSession()
    fakePrisma.runTransaction.mockRejectedValueOnce(new Error('connection lost'))

    const response = await refreshWith(server, token)

    expect(response.status).toBe(500)
    expect(errorCodeOf(response)).toBe('INTERNAL')
    expect(response.text).not.toContain('connection lost')
    expect(findRefreshCookie(response)).toBeUndefined()
    expect(refreshTokenOf(token)?.rotatedAt).toBeNull()
  })

  test('answers 401 for an expired token and does not rotate it', async () => {
    const token = await startSession()
    const row = refreshTokenOf(token)
    if (row) row.expiresAt = new Date(Date.now() - 1000)

    const response = await refreshWith(server, token)

    expect(response.status).toBe(401)
    expect(findRefreshCookie(response)).toMatch(CLEARED_COOKIE_PATTERN)
    expect(refreshTokenOf(token)?.rotatedAt).toBeNull()
  })

  test('answers the same 401 for no cookie, a bad token, an unknown token and a replay', async () => {
    const token = await startSession()
    await refreshWith(server, token)
    setRotatedAgo(token, BEYOND_REUSE_WINDOW_MS)

    const answers = [
      await refreshWith(server),
      await refreshWith(server, 'garbage'),
      await refreshWith(server, 'x'.repeat(1000)),
      await refreshWith(server, generateToken()),
      await refreshWith(server, token),
    ]

    for (const response of answers) {
      expect(response.status).toBe(401)
      expect(response.body).toEqual({
        error: { code: 'UNAUTHORIZED', message: 'Authentication is required' },
      })
      expect(errorResponseSchema.safeParse(response.body).success).toBe(true)
      expect(findRefreshCookie(response)).toMatch(CLEARED_COOKIE_PATTERN)
    }
  })

  test('signs no access token for a refresh that fails', async () => {
    const signAsync = vi.spyOn(jwtService, 'signAsync')

    await refreshWith(server, 'garbage')

    expect(signAsync).not.toHaveBeenCalled()
    signAsync.mockRestore()
  })

  test('answers 401 when the user of a token no longer exists', async () => {
    const token = await startSession()
    db.users.length = 0

    const response = await refreshWith(server, token)

    expect(response.status).toBe(401)
    expect(errorCodeOf(response)).toBe('UNAUTHORIZED')
  })

  test('answers 401 and clears the cookie for a banned account with a live session', async () => {
    const token = await startSession()
    banUser(REGISTRATION.email)

    const response = await refreshWith(server, token)

    expect(response.status).toBe(401)
    expect(errorCodeOf(response)).toBe('UNAUTHORIZED')
    expect(findRefreshCookie(response)).toMatch(CLEARED_COOKIE_PATTERN)
  })

  test('leaves no session of a banned account behind', async () => {
    const token = await startSession()
    banUser(REGISTRATION.email)

    await refreshWith(server, token)

    expect(allTokens()).toHaveLength(0)
  })

  test('does not take an access token for a refresh token', async () => {
    const { body } = await registerUser(server)

    const response = await refreshWith(server, body.accessToken)

    expect(response.status).toBe(401)
  })
})
