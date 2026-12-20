import { createHash } from 'node:crypto'
import type { INestApplication } from '@nestjs/common'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { DEFAULT_LANGUAGE, DEFAULT_TEXT_SIZE, DEFAULT_THEME } from '@atrium/shared'
import type { PrismaService } from '@common/prisma'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import { PASSWORD, USER_NAME } from '@tests/support/constants'
import { readRefreshToken } from '@tests/support/http/auth'
import { errorCodeOf } from '@tests/support/http/error-code'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import { resetRedisRateLimits } from '@tests/support/integration/rate-limits'
import { LOGIN_PATH, REGISTER_PATH } from '@tests/support/paths/auth'

const ME_PATH = '/api/v1/auth/me'

const EMAIL_DOMAIN = '@register-login-integration.test'

const CONCURRENT_REGISTRATIONS = 3

const REFRESH_TOKEN_LIFETIME_MS = 30 * 24 * 60 * 60 * 1000

const CLOCK_TOLERANCE_MS = 60_000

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

describe('POST /api/v1/auth/register on PostgreSQL', () => {
  test('stores the email in lowercase and only the hash of the password', async () => {
    const email = uniqueEmail()

    const response = await register(`  ${email.toUpperCase()} `)

    const stored = await prisma.db.user.findUnique({ where: { email } })

    expect(response.status).toBe(201)
    expect(response.body.user.email).toBe(email)
    expect(stored?.id).toBe(response.body.user.id)
    expect(stored?.passwordHash).toMatch(/^\$argon2id\$/)
    expect(stored?.passwordHash).not.toContain(PASSWORD)
  })

  test('gives a new account the default language, theme and accessibility settings', async () => {
    const email = uniqueEmail()

    const response = await register(email)

    const stored = await prisma.db.user.findUnique({ where: { email } })

    const defaults = {
      language: DEFAULT_LANGUAGE,
      theme: DEFAULT_THEME,
      textSize: DEFAULT_TEXT_SIZE,
      highContrast: false,
      underlineLinks: false,
      reduceMotion: false,
    }

    expect(response.body.user).toMatchObject(defaults)
    expect(stored).toMatchObject(defaults)
  })

  test('answers 409 for the same email in another case', async () => {
    const email = uniqueEmail()

    await register(email)
    const response = await register(email.toUpperCase())

    expect(response.status).toBe(409)
    expect(errorCodeOf(response)).toBe('CONFLICT')
    expect(response.body.error.details).toEqual({ email: 'EMAIL_TAKEN' })
  })

  test('answers one 201 and 409 for the rest of concurrent registrations', async () => {
    const email = uniqueEmail()

    const responses = await Promise.all(
      Array.from({ length: CONCURRENT_REGISTRATIONS }, () => register(email)),
    )

    const statuses = responses.map(({ status }) => status).sort()
    const storedCount = await prisma.db.user.count({ where: { email } })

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

    await prisma.db.user.delete({ where: { email } })

    const me = await request(server)
      .get(ME_PATH)
      .set('Authorization', `Bearer ${body.accessToken}`)

    expect(me.status).toBe(401)
    expect(errorCodeOf(me)).toBe('UNAUTHORIZED')
  })

  test('answers 401 without a token', async () => {
    const me = await request(server).get(ME_PATH)

    expect(me.status).toBe(401)
  })
})

describe('POST /api/v1/auth/login on PostgreSQL', () => {
  test('answers the language, the theme and the accessibility settings stored on the account', async () => {
    const email = uniqueEmail()
    await register(email)
    await prisma.db.user.update({
      where: { email },
      data: { language: 'en', theme: 'dark', textSize: 'large', reduceMotion: true },
    })

    const response = await logIn(email)

    expect(response.body.user).toMatchObject({
      language: 'en',
      theme: 'dark',
      textSize: 'large',
      reduceMotion: true,
    })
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
    const rows = await prisma.db.refreshToken.findMany({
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

    const rows = await prisma.db.refreshToken.findMany({
      where: { userId: body.user.id },
    })
    const sessionIds = new Set(rows.map(({ sessionId }) => sessionId))

    expect(rows).toHaveLength(3)
    expect(sessionIds.size).toBe(3)
  })

  test('deleting the user deletes its refresh tokens', async () => {
    const email = uniqueEmail()
    const { body } = await register(email)

    await prisma.db.user.delete({ where: { email } })

    const count = await prisma.db.refreshToken.count({
      where: { userId: body.user.id },
    })

    expect(count).toBe(0)
  })
})
