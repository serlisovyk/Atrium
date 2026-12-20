import type { INestApplication } from '@nestjs/common'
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
import {
  createTestApp,
  resetFakeRateLimits,
} from '@tests/support/app/create-test-app'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import {
  findRefreshCookie,
  logInUser,
  readRefreshToken,
  REGISTRATION,
  registerUser,
} from '@tests/support/http/auth'
import { LOGIN_PATH } from '@tests/support/paths/auth'
import { refreshTokenOf } from '@tests/support/seed/users'

const REFRESH_TOKEN_LIFETIME_MS = 30 * 24 * 60 * 60 * 1000

const CLOCK_TOLERANCE_MS = 60_000

let app: INestApplication
let server: App

beforeAll(async () => {
  ;({ app, server } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(() => {
  resetFakePrisma()
  resetFakeRateLimits()
})

afterEach(() => vi.useRealTimers())

describe('the refresh cookie of registration and login', () => {
  const openSession = [
    ['registration', () => registerUser(server)],
    [
      'login',
      async () => {
        await registerUser(server)

        return logInUser(server)
      },
    ],
  ] as const

  test.each(openSession)(
    '%s sets a strict httpOnly cookie scoped to the auth routes',
    async (_label, open) => {
      const response = await open()

      const cookie = findRefreshCookie(response)

      expect(cookie).toContain('HttpOnly')
      expect(cookie).toContain('SameSite=Strict')
      expect(cookie).toContain('Path=/api/v1/auth')
      expect(cookie).toContain('Max-Age=2592000')
      expect(cookie).not.toContain('Secure')
    },
  )

  test.each(openSession)(
    '%s keeps the refresh token out of the body',
    async (_label, open) => {
      const response = await open()

      expect(response.text).not.toContain(readRefreshToken(response))
      expect(Object.keys(response.body).sort()).toEqual(['accessToken', 'user'])
    },
  )

  test.each(openSession)(
    '%s stores only the hash of the token for 30 days',
    async (_label, open) => {
      const response = await open()

      const token = readRefreshToken(response)
      const row = refreshTokenOf(token)

      expect(row).toBeDefined()
      expect(row?.userId).toBe(response.body.user.id)
      expect(row?.rotatedAt).toBeNull()
      expect(
        Math.abs(
          (row?.expiresAt.getTime() ?? 0) - Date.now() - REFRESH_TOKEN_LIFETIME_MS,
        ),
      ).toBeLessThan(CLOCK_TOLERANCE_MS)
    },
  )

  test('every login opens a session of its own', async () => {
    await registerUser(server)
    await logInUser(server)
    await logInUser(server)

    const sessionIds = db.refreshTokens.map(({ sessionId }) => sessionId)

    expect(sessionIds).toHaveLength(3)
    expect(new Set(sessionIds).size).toBe(3)
  })

  test('sets no cookie when the credentials are wrong', async () => {
    await registerUser(server)

    const response = await request(server)
      .post(LOGIN_PATH)
      .send({ email: REGISTRATION.email, password: 'wrong password' })

    expect(findRefreshCookie(response)).toBeUndefined()
    expect(db.refreshTokens.length).toBe(1)
  })

  test('marks the cookie Secure in production', async () => {
    const production = await createTestApp({
      config: { 'app.isProduction': true },
    })

    try {
      const response = await registerUser(production.server)

      expect(findRefreshCookie(response)).toContain('Secure')
    } finally {
      await production.app.close()
    }
  })
})
