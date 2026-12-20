import { createHash } from 'node:crypto'
import type { INestApplication } from '@nestjs/common'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { authResponseSchema } from '@atrium/shared'
import type { PrismaService } from '@common/prisma'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import { PASSWORD, USER_NAME } from '@tests/support/constants'
import {
  CLEARED_COOKIE_PATTERN,
  readRefreshToken,
  REFRESH_COOKIE_NAME,
} from '@tests/support/http/auth'
import { errorCodeOf } from '@tests/support/http/error-code'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import { resetRedisRateLimits } from '@tests/support/integration/rate-limits'
import { LOGIN_PATH, REFRESH_PATH, REGISTER_PATH } from '@tests/support/paths/auth'

const ME_PATH = '/api/v1/auth/me'

const EMAIL_DOMAIN = '@refresh-logout-integration.test'

const WITHIN_REUSE_WINDOW_MS = 9_000

const BEYOND_REUSE_WINDOW_MS = 11_000

const UNKNOWN_TOKEN_LENGTH = 43

const LOGOUT_PATH = '/api/v1/auth/logout'

let app: INestApplication
let prisma: PrismaService
let server: App

const { deleteTestData } = createIntegrationHelpers(
  () => server,
  () => prisma,
  EMAIL_DOMAIN,
)

function uniqueEmail() {
  return `${crypto.randomUUID()}${EMAIL_DOMAIN}`
}

function register(email: string) {
  return request(server)
    .post(REGISTER_PATH)
    .send({ email, name: USER_NAME, password: PASSWORD })
}

function logIn(email: string, password = PASSWORD) {
  return request(server).post(LOGIN_PATH).send({ email, password })
}

function refreshWith(token?: string) {
  const call = request(server).post(REFRESH_PATH)

  return token ? call.set('Cookie', `${REFRESH_COOKIE_NAME}=${token}`) : call
}

function logOutWith(token?: string) {
  const call = request(server).post(LOGOUT_PATH)

  return token ? call.set('Cookie', `${REFRESH_COOKIE_NAME}=${token}`) : call
}

function hashToken(token: string) {
  return createHash('sha256').update(token).digest('hex')
}

beforeAll(async () => {
  ;({ app, prisma, server } = await createIntegrationApp())
})

beforeEach(() => resetRedisRateLimits())

afterAll(async () => {
  await deleteTestData()
  await app.close()
})

describe('POST /api/v1/auth/refresh on PostgreSQL', () => {
  async function startSession() {
    const email = uniqueEmail()

    const response = await register(email)

    return {
      email,
      userId: authResponseSchema.parse(response.body).user.id,
      token: readRefreshToken(response),
    }
  }

  function rowsOf(userId: string) {
    return prisma.db.refreshToken.findMany({ where: { userId } })
  }

  function rotateBack(userId: string, milliseconds: number) {
    return prisma.db.refreshToken.updateMany({
      where: { userId, rotatedAt: { not: null } },
      data: { rotatedAt: new Date(Date.now() - milliseconds) },
    })
  }

  test('rotates the token: marks it and stores a successor of the same session', async () => {
    const { userId, token } = await startSession()

    const response = await refreshWith(token)

    const rows = await rowsOf(userId)
    const previous = rows.find((row) => row.tokenHash === hashToken(token))
    const successor = rows.find(
      (row) => row.tokenHash === hashToken(readRefreshToken(response)),
    )

    expect(response.status).toBe(200)
    expect(response.body.user.id).toBe(userId)
    expect(previous?.rotatedAt).toBeInstanceOf(Date)
    expect(successor?.rotatedAt).toBeNull()
    expect(successor?.sessionId).toBe(previous?.sessionId)
  })

  test('answers the new access token that /me accepts', async () => {
    const { userId, token } = await startSession()

    const response = await refreshWith(token)

    const me = await request(server)
      .get(ME_PATH)
      .set('Authorization', `Bearer ${response.body.accessToken}`)

    expect(me.status).toBe(200)
    expect(me.body.user.id).toBe(userId)
  })

  test('issues another successor for a replay within 10 seconds and keeps the session', async () => {
    const { userId, token } = await startSession()
    const first = await refreshWith(token)
    await rotateBack(userId, WITHIN_REUSE_WINDOW_MS)

    const replay = await refreshWith(token)

    const withFirst = await refreshWith(readRefreshToken(first))
    const rows = await rowsOf(userId)

    expect(replay.status).toBe(200)
    expect(readRefreshToken(replay)).not.toBe(readRefreshToken(first))
    expect(withFirst.status).toBe(200)
    expect(new Set(rows.map(({ sessionId }) => sessionId)).size).toBe(1)
  })

  test('deletes every session of the user for a replay after 10 seconds', async () => {
    const { email, userId, token } = await startSession()
    const otherDevice = await logIn(email)
    const first = await refreshWith(token)
    await rotateBack(userId, BEYOND_REUSE_WINDOW_MS)

    const replay = await refreshWith(token)

    const withSuccessor = await refreshWith(readRefreshToken(first))
    const withOtherDevice = await refreshWith(readRefreshToken(otherDevice))

    expect(replay.status).toBe(401)
    expect(errorCodeOf(replay)).toBe('UNAUTHORIZED')
    expect(await rowsOf(userId)).toHaveLength(0)
    expect(withSuccessor.status).toBe(401)
    expect(withOtherDevice.status).toBe(401)
  })

  test('leaves the sessions of other users alone when a token is replayed', async () => {
    const thief = await startSession()
    const other = await startSession()
    await refreshWith(thief.token)
    await rotateBack(thief.userId, BEYOND_REUSE_WINDOW_MS)

    await refreshWith(thief.token)

    expect(await rowsOf(thief.userId)).toHaveLength(0)
    expect(await rowsOf(other.userId)).toHaveLength(1)
  })

  test('answers 401 for an expired token and clears the cookie', async () => {
    const { userId, token } = await startSession()
    await prisma.db.refreshToken.updateMany({
      where: { userId },
      data: { expiresAt: new Date(Date.now() - 1000) },
    })

    const response = await refreshWith(token)

    const [cookie] = response.get('Set-Cookie') ?? []
    const [row] = await rowsOf(userId)

    expect(response.status).toBe(401)
    expect(cookie).toMatch(CLEARED_COOKIE_PATTERN)
    expect(row?.rotatedAt).toBeNull()
  })

  test.each([
    ['no cookie', undefined],
    ['a garbage token', 'garbage'],
    ['an unknown token', 'A'.repeat(UNKNOWN_TOKEN_LENGTH)],
  ])('answers 401 with %s', async (_label, token) => {
    const response = await refreshWith(token)

    expect(response.status).toBe(401)
    expect(errorCodeOf(response)).toBe('UNAUTHORIZED')
  })

  test('answers 401 to the token of a deleted user', async () => {
    const { email, token } = await startSession()
    await prisma.db.user.delete({ where: { email } })

    const response = await refreshWith(token)

    expect(response.status).toBe(401)
  })

  test('keeps both sessions logged in when two tabs refresh at the same moment', async () => {
    const { userId, token } = await startSession()

    const [first, second] = await Promise.all([
      refreshWith(token),
      refreshWith(token),
    ])

    const rows = await rowsOf(userId)
    const withFirst = await refreshWith(readRefreshToken(first))
    const withSecond = await refreshWith(readRefreshToken(second))

    expect(first.status).toBe(200)
    expect(second.status).toBe(200)
    expect(readRefreshToken(first)).not.toBe(readRefreshToken(second))
    expect(withFirst.status).toBe(200)
    expect(withSecond.status).toBe(200)
    expect(rows).toHaveLength(3)
    expect(new Set(rows.map(({ sessionId }) => sessionId)).size).toBe(1)
  })
})

describe('POST /api/v1/auth/logout on PostgreSQL', () => {
  test('deletes the whole session and keeps the other device logged in', async () => {
    const email = uniqueEmail()
    const registration = await register(email)
    const otherDevice = await logIn(email)
    const first = readRefreshToken(registration)
    const second = readRefreshToken(await refreshWith(first))
    const { id: userId } = authResponseSchema.parse(registration.body).user

    const response = await logOutWith(second)

    const withFirst = await refreshWith(first)
    const withSecond = await refreshWith(second)
    const withOtherDevice = await refreshWith(readRefreshToken(otherDevice))
    const sessionIds = (
      await prisma.db.refreshToken.findMany({ where: { userId } })
    ).map(({ sessionId }) => sessionId)

    expect(response.status).toBe(204)
    expect(response.get('Set-Cookie')?.[0]).toMatch(CLEARED_COOKIE_PATTERN)
    expect(withFirst.status).toBe(401)
    expect(withSecond.status).toBe(401)
    expect(withOtherDevice.status).toBe(200)
    expect(new Set(sessionIds).size).toBe(1)
  })

  test('answers 401 to refresh after logout', async () => {
    const email = uniqueEmail()
    const token = readRefreshToken(await register(email))

    await logOutWith(token)

    const response = await refreshWith(token)

    expect(response.status).toBe(401)
    expect(errorCodeOf(response)).toBe('UNAUTHORIZED')
  })

  test.each([
    ['no cookie', undefined],
    ['an unknown token', 'A'.repeat(UNKNOWN_TOKEN_LENGTH)],
  ])('answers 204 with %s', async (_label, token) => {
    const response = await logOutWith(token)

    expect(response.status).toBe(204)
  })
})

describe('a banned account on PostgreSQL', () => {
  async function registerBanned() {
    const email = uniqueEmail()
    const registration = await register(email)
    const { id } = authResponseSchema.parse(registration.body).user

    await prisma.db.user.update({
      where: { id },
      data: { bannedAt: new Date(), banReason: 'Spam' },
    })

    return { email, id, registration }
  }

  test('logs in with the same 401 as a wrong password', async () => {
    const { email } = await registerBanned()

    const wrongPassword = await logIn(email, 'wrong password')
    const response = await logIn(email)

    expect(response.status).toBe(401)
    expect(response.body).toEqual(wrongPassword.body)
    expect(errorCodeOf(response)).toBe('INVALID_CREDENTIALS')
  })

  test('refreshes no session and clears the cookie', async () => {
    const { registration } = await registerBanned()

    const response = await refreshWith(readRefreshToken(registration))

    expect(response.status).toBe(401)
    expect(response.get('Set-Cookie')?.[0]).toMatch(CLEARED_COOKIE_PATTERN)
  })

  test('leaves no session behind after a refresh was tried', async () => {
    const { id, registration } = await registerBanned()

    await refreshWith(readRefreshToken(registration))

    expect(await prisma.db.refreshToken.count({ where: { userId: id } })).toBe(0)
  })

  test('answers 401 to the current user and to the account', async () => {
    const { registration } = await registerBanned()
    const { accessToken } = authResponseSchema.parse(registration.body)

    const me = await request(server)
      .get(ME_PATH)
      .set('Authorization', `Bearer ${accessToken}`)
    const account = await request(server)
      .get('/api/v1/account')
      .set('Authorization', `Bearer ${accessToken}`)

    expect(me.status).toBe(401)
    expect(account.status).toBe(401)
  })

  test('logs in again once the ban is cleared', async () => {
    const { email, id } = await registerBanned()

    await prisma.db.user.update({
      where: { id },
      data: { bannedAt: null, banReason: null },
    })

    const response = await logIn(email)

    expect(response.status).toBe(200)
  })
})
