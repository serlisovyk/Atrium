import { createHash } from 'node:crypto'
import type { INestApplication } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import { ThrottlerStorage, ThrottlerStorageService } from '@nestjs/throttler'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { authResponseSchema, DEFAULT_LANGUAGE, DEFAULT_THEME } from '@atrium/shared'
import { AppModule } from '@app/module'
import { PrismaService } from '@common/prisma'
import { setupApp } from '@shared/setup'

const REGISTER_PATH = '/api/v1/auth/register'

const LOGIN_PATH = '/api/v1/auth/login'

const ME_PATH = '/api/v1/auth/me'

const PASSWORD = 'correct horse battery'

const EMAIL_DOMAIN = '@auth-integration.test'

const CONCURRENT_REGISTRATIONS = 3

const REFRESH_COOKIE_NAME = 'atrium_refresh'

const REFRESH_TOKEN_LIFETIME_MS = 30 * 24 * 60 * 60 * 1000

const CLOCK_TOLERANCE_MS = 60_000

const WITHIN_REUSE_WINDOW_MS = 9_000

const BEYOND_REUSE_WINDOW_MS = 11_000

const UNKNOWN_TOKEN_LENGTH = 43

const REFRESH_PATH = '/api/v1/auth/refresh'

const LOGOUT_PATH = '/api/v1/auth/logout'

const CLEARED_COOKIE_PATTERN = /^atrium_refresh=;/

const throttlerStorage = new ThrottlerStorageService()

let app: INestApplication
let prisma: PrismaService
let server: App

function uniqueEmail() {
  return `${crypto.randomUUID()}${EMAIL_DOMAIN}`
}

function register(email: string) {
  return request(server)
    .post(REGISTER_PATH)
    .send({ email, name: 'Ada Lovelace', password: PASSWORD })
}

function logIn(email: string, password = PASSWORD) {
  return request(server).post(LOGIN_PATH).send({ email, password })
}

function readRefreshToken(response: request.Response) {
  const cookies = response.get('Set-Cookie') ?? []

  const cookie = cookies.find((item) => item.startsWith(`${REFRESH_COOKIE_NAME}=`))

  const token = cookie?.split(';')[0]?.slice(REFRESH_COOKIE_NAME.length + 1)

  if (!token) throw new Error('The response sets no refresh cookie')

  return token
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
  const moduleRef = await Test.createTestingModule({
    imports: [AppModule],
  })
    .overrideProvider(ThrottlerStorage)
    .useValue(throttlerStorage)
    .compile()

  app = moduleRef.createNestApplication()
  app.useLogger(false)
  setupApp(app)
  await app.init()

  prisma = app.get(PrismaService)
  server = app.getHttpServer()
})

beforeEach(() => {
  throttlerStorage.onApplicationShutdown()
})

afterAll(async () => {
  await prisma.user.deleteMany({ where: { email: { endsWith: EMAIL_DOMAIN } } })
  await app.close()
})

describe('POST /api/v1/auth/register on PostgreSQL', () => {
  test('stores the email in lowercase and only the hash of the password', async () => {
    const email = uniqueEmail()

    const response = await register(`  ${email.toUpperCase()} `)

    const stored = await prisma.user.findUnique({ where: { email } })

    expect(response.status).toBe(201)
    expect(response.body.user.email).toBe(email)
    expect(stored?.id).toBe(response.body.user.id)
    expect(stored?.passwordHash).toMatch(/^\$argon2id\$/)
    expect(stored?.passwordHash).not.toContain(PASSWORD)
  })

  test('gives a new account the default language and theme', async () => {
    const email = uniqueEmail()

    const response = await register(email)

    const stored = await prisma.user.findUnique({ where: { email } })

    expect(response.body.user).toMatchObject({
      language: DEFAULT_LANGUAGE,
      theme: DEFAULT_THEME,
    })
    expect(stored).toMatchObject({
      language: DEFAULT_LANGUAGE,
      theme: DEFAULT_THEME,
    })
  })

  test('answers 409 for the same email in another case', async () => {
    const email = uniqueEmail()

    await register(email)
    const response = await register(email.toUpperCase())

    expect(response.status).toBe(409)
    expect(response.body.error.code).toBe('CONFLICT')
    expect(response.body.error.details).toEqual({ email: 'EMAIL_TAKEN' })
  })

  test('answers one 201 and 409 for the rest of concurrent registrations', async () => {
    const email = uniqueEmail()

    const responses = await Promise.all(
      Array.from({ length: CONCURRENT_REGISTRATIONS }, () => register(email)),
    )

    const statuses = responses.map(({ status }) => status).sort()
    const storedCount = await prisma.user.count({ where: { email } })

    expect(statuses).toEqual([
      201,
      ...Array<number>(CONCURRENT_REGISTRATIONS - 1).fill(409),
    ])
    expect(storedCount).toBe(1)
  })
})

describe('GET /api/v1/auth/me on PostgreSQL', () => {
  test('recognizes a logged in user by the access token', async () => {
    const email = uniqueEmail()
    await register(email)
    const login = await logIn(email)

    const me = await request(server)
      .get(ME_PATH)
      .set('Authorization', `Bearer ${login.body.accessToken}`)

    expect(me.status).toBe(200)
    expect(me.body.user).toEqual(login.body.user)
    expect(me.body.user.email).toBe(email)
  })

  test('answers 401 to a valid token of a user that was deleted', async () => {
    const email = uniqueEmail()
    await register(email)
    const { body } = await logIn(email)

    await prisma.user.delete({ where: { email } })

    const me = await request(server)
      .get(ME_PATH)
      .set('Authorization', `Bearer ${body.accessToken}`)

    expect(me.status).toBe(401)
    expect(me.body.error.code).toBe('UNAUTHORIZED')
  })

  test('answers 401 without a token', async () => {
    const me = await request(server).get(ME_PATH)

    expect(me.status).toBe(401)
  })
})

describe('POST /api/v1/auth/login on PostgreSQL', () => {
  test('answers the language and the theme stored on the account', async () => {
    const email = uniqueEmail()
    await register(email)
    await prisma.user.update({
      where: { email },
      data: { language: 'en', theme: 'dark' },
    })

    const response = await logIn(email)

    expect(response.body.user).toMatchObject({ language: 'en', theme: 'dark' })
  })

  test('logs a registered user in with the email in any letter case', async () => {
    const email = uniqueEmail()
    await register(email)

    const login = await logIn(`  ${email.toUpperCase()} `)

    expect(login.status).toBe(200)
    expect(login.body.user.email).toBe(email)
    expect(login.body.accessToken.split('.')).toHaveLength(3)
  })

  test('answers the same 401 for a wrong password and an unknown email', async () => {
    const email = uniqueEmail()
    await register(email)

    const wrongPassword = await logIn(email, 'wrong password')
    const unknownEmail = await logIn(uniqueEmail())

    expect(wrongPassword.status).toBe(401)
    expect(unknownEmail.status).toBe(401)
    expect(unknownEmail.body).toEqual(wrongPassword.body)
  })
})

describe('refresh sessions of login and registration on PostgreSQL', () => {
  test('registration stores the hash of the cookie token for 30 days', async () => {
    const email = uniqueEmail()

    const response = await register(email)

    const token = readRefreshToken(response)
    const rows = await prisma.refreshToken.findMany({
      where: { userId: response.body.user.id },
    })
    const [row] = rows

    expect(rows).toHaveLength(1)
    expect(row?.tokenHash).toBe(hashToken(token))
    expect(row?.rotatedAt).toBeNull()
    expect(
      Math.abs(
        (row?.expiresAt.getTime() ?? 0) - Date.now() - REFRESH_TOKEN_LIFETIME_MS,
      ),
    ).toBeLessThan(CLOCK_TOLERANCE_MS)
  })

  test('every login opens a session of its own', async () => {
    const email = uniqueEmail()
    const { body } = await register(email)

    await logIn(email)
    await logIn(email)

    const rows = await prisma.refreshToken.findMany({
      where: { userId: body.user.id },
    })
    const sessionIds = new Set(rows.map(({ sessionId }) => sessionId))

    expect(rows).toHaveLength(3)
    expect(sessionIds.size).toBe(3)
  })

  test('deleting the user deletes its refresh tokens', async () => {
    const email = uniqueEmail()
    const { body } = await register(email)

    await prisma.user.delete({ where: { email } })

    const count = await prisma.refreshToken.count({
      where: { userId: body.user.id },
    })

    expect(count).toBe(0)
  })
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
    return prisma.refreshToken.findMany({ where: { userId } })
  }

  function rotateBack(userId: string, milliseconds: number) {
    return prisma.refreshToken.updateMany({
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
    expect(replay.body.error.code).toBe('UNAUTHORIZED')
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
    await prisma.refreshToken.updateMany({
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
    expect(response.body.error.code).toBe('UNAUTHORIZED')
  })

  test('answers 401 to the token of a deleted user', async () => {
    const { email, token } = await startSession()
    await prisma.user.delete({ where: { email } })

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
      await prisma.refreshToken.findMany({ where: { userId } })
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
    expect(response.body.error.code).toBe('UNAUTHORIZED')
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

    await prisma.user.update({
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
    expect(response.body.error.code).toBe('INVALID_CREDENTIALS')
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

    expect(await prisma.refreshToken.count({ where: { userId: id } })).toBe(0)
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

    await prisma.user.update({
      where: { id },
      data: { bannedAt: null, banReason: null },
    })

    const response = await logIn(email)

    expect(response.status).toBe(200)
  })
})
