import type { INestApplication } from '@nestjs/common'
import type request from 'supertest'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import {
  authResponseSchema,
  DEFAULT_LANGUAGE,
  DEFAULT_TEXT_SIZE,
  DEFAULT_THEME,
} from '@atrium/shared'
import type { PrismaService } from '@common/prisma'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import { PASSWORD, USER_NAME, NEW_PASSWORD } from '@tests/support/constants'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import {
  CLEARED_COOKIE_PATTERN,
  readRefreshToken,
  refreshWith,
} from '@tests/support/http/auth'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import { resetRedisRateLimits } from '@tests/support/integration/rate-limits'

const EMAIL_DOMAIN = '@account-integration.test'

let app: INestApplication
let prisma: PrismaService
let api: ApiClient

const { uniqueEmail, logIn, deleteTestData } = createIntegrationHelpers(
  () => api,
  () => prisma,
  EMAIL_DOMAIN,
)

interface Device {
  userId: string
  accessToken: string
  refreshToken: string
}

function openDevice(response: request.Response): Device {
  const { accessToken, user } = authResponseSchema.parse(response.body)

  return { userId: user.id, accessToken, refreshToken: readRefreshToken(response) }
}

async function logInDevice(email: string, password = PASSWORD) {
  return openDevice(await logIn(email, password))
}

async function registerDevice(email: string) {
  const response = await api.anonymous.post(API_ROUTES.auth.register, {
    email,
    name: USER_NAME,
    password: PASSWORD,
  })

  return openDevice(response)
}

function changePassword({ accessToken }: Device, body: object) {
  return api.withToken(accessToken).post(API_ROUTES.account.password, body)
}

function countSessions(userId: string) {
  return prisma.db.refreshToken
    .findMany({ where: { userId }, distinct: ['sessionId'] })
    .then((rows) => rows.length)
}

async function twoDevices() {
  const email = uniqueEmail()

  const own = await registerDevice(email)
  const other = await logInDevice(email)

  return { email, own, other }
}

beforeAll(async () => {
  ;({ app, prisma, api } = await createIntegrationApp())
})

beforeEach(() => resetRedisRateLimits())

afterAll(async () => {
  await deleteTestData()
  await app.close()
})

describe('POST /api/v1/account/password on PostgreSQL', () => {
  test('closes the refresh tokens of the other device and keeps the own one', async () => {
    const { own, other } = await twoDevices()

    const response = await changePassword(own, {
      currentPassword: PASSWORD,
      newPassword: NEW_PASSWORD,
    })

    const ownRefresh = await refreshWith(api, own.refreshToken)
    const otherRefresh = await refreshWith(api, other.refreshToken)

    expect(response.status).toBe(204)
    expect(ownRefresh.status).toBe(200)
    expect(otherRefresh.status).toBe(401)
    expect(await countSessions(own.userId)).toBe(1)
  })

  test('stores an argon2 hash of the new password and logs in with it only', async () => {
    const { email, own } = await twoDevices()

    await changePassword(own, {
      currentPassword: PASSWORD,
      newPassword: NEW_PASSWORD,
    })

    const storedUser = await prisma.db.user.findUnique({ where: { email } })
    const withNew = await api.anonymous.post(API_ROUTES.auth.login, {
      email,
      password: NEW_PASSWORD,
    })
    const withOld = await api.anonymous.post(API_ROUTES.auth.login, {
      email,
      password: PASSWORD,
    })

    expect(storedUser?.passwordHash).toMatch(/^\$argon2id\$/)
    expect(storedUser?.passwordHash).not.toContain(NEW_PASSWORD)
    expect(withNew.status).toBe(200)
    expect(withOld.status).toBe(401)
  })

  test('keeps the password and every session when the current password is wrong', async () => {
    const { email, own, other } = await twoDevices()
    const before = await prisma.db.user.findUnique({ where: { email } })

    const response = await changePassword(own, {
      currentPassword: 'wrong password',
      newPassword: NEW_PASSWORD,
    })

    const after = await prisma.db.user.findUnique({ where: { email } })
    const otherRefresh = await refreshWith(api, other.refreshToken)

    expect(response.status).toBe(400)
    expect(response.body.error.details).toEqual({
      currentPassword: 'WRONG_PASSWORD',
    })
    expect(after?.passwordHash).toBe(before?.passwordHash)
    expect(otherRefresh.status).toBe(200)
  })

  test('survives a rotation of the own session: the new access token still names it', async () => {
    const { own, other } = await twoDevices()
    const refreshed = openDevice(await refreshWith(api, own.refreshToken))

    const response = await changePassword(refreshed, {
      currentPassword: PASSWORD,
      newPassword: NEW_PASSWORD,
    })

    const ownRefresh = await refreshWith(api, refreshed.refreshToken)
    const otherRefresh = await refreshWith(api, other.refreshToken)

    expect(response.status).toBe(204)
    expect(ownRefresh.status).toBe(200)
    expect(otherRefresh.status).toBe(401)
  })

  test('leaves the sessions of other users alone', async () => {
    const { own } = await twoDevices()
    const stranger = await registerDevice(uniqueEmail())

    await changePassword(own, {
      currentPassword: PASSWORD,
      newPassword: NEW_PASSWORD,
    })

    const strangerRefresh = await refreshWith(api, stranger.refreshToken)

    expect(strangerRefresh.status).toBe(200)
  })
})

describe('POST /api/v1/account/logout-all on PostgreSQL', () => {
  test('closes every session, the own one included, and clears the cookie', async () => {
    const { own, other } = await twoDevices()

    const response = await api
      .withToken(own.accessToken)
      .post(API_ROUTES.account.logoutAll)

    const ownRefresh = await refreshWith(api, own.refreshToken)
    const otherRefresh = await refreshWith(api, other.refreshToken)

    expect(response.status).toBe(204)
    expect(response.get('Set-Cookie')?.[0]).toMatch(CLEARED_COOKIE_PATTERN)
    expect(ownRefresh.status).toBe(401)
    expect(otherRefresh.status).toBe(401)
    expect(await countSessions(own.userId)).toBe(0)
  })

  test('leaves the sessions of other users alone', async () => {
    const { own } = await twoDevices()
    const stranger = await registerDevice(uniqueEmail())

    await api.withToken(own.accessToken).post(API_ROUTES.account.logoutAll)

    const strangerRefresh = await refreshWith(api, stranger.refreshToken)

    expect(strangerRefresh.status).toBe(200)
  })
})

describe('GET and PATCH /api/v1/account on PostgreSQL', () => {
  function patchAccount({ accessToken }: Device, body: object) {
    return api.withToken(accessToken).patch(API_ROUTES.account.root, body)
  }

  test('reads the name, the language and the theme of the caller, with the defaults for a new account', async () => {
    const { accessToken, userId } = await registerDevice(uniqueEmail())

    const response = await api.withToken(accessToken).get(API_ROUTES.account.root)

    expect(response.status).toBe(200)
    expect(response.body.user).toMatchObject({
      id: userId,
      name: USER_NAME,
      language: DEFAULT_LANGUAGE,
      theme: DEFAULT_THEME,
      textSize: DEFAULT_TEXT_SIZE,
      highContrast: false,
      underlineLinks: false,
      reduceMotion: false,
    })
  })

  test('stores the change, and the next login and refresh answer it', async () => {
    const email = uniqueEmail()
    const device = await registerDevice(email)

    const response = await patchAccount(device, {
      name: 'Ada King',
      language: 'en',
      theme: 'dark',
      textSize: 'xlarge',
      highContrast: true,
      underlineLinks: true,
      reduceMotion: true,
    })

    const storedUser = await prisma.db.user.findUnique({
      where: { id: device.userId },
    })

    const login = await api.anonymous.post(API_ROUTES.auth.login, {
      email,
      password: PASSWORD,
    })

    const refresh = await refreshWith(api, device.refreshToken)

    const expected = {
      name: 'Ada King',
      language: 'en',
      theme: 'dark',
      textSize: 'xlarge',
      highContrast: true,
      underlineLinks: true,
      reduceMotion: true,
    }

    expect(response.status).toBe(200)
    expect(response.body.user).toMatchObject(expected)
    expect(storedUser).toMatchObject(expected)
    expect(login.body.user).toMatchObject(expected)
    expect(refresh.body.user).toMatchObject(expected)
  })

  test('changes one field and keeps the rest', async () => {
    const device = await registerDevice(uniqueEmail())

    await patchAccount(device, { theme: 'light' })

    const storedUser = await prisma.db.user.findUnique({
      where: { id: device.userId },
    })

    expect(storedUser).toMatchObject({
      name: USER_NAME,
      language: DEFAULT_LANGUAGE,
      theme: 'light',
    })
  })

  test('leaves the account of another user alone', async () => {
    const own = await registerDevice(uniqueEmail())
    const stranger = await registerDevice(uniqueEmail())

    await patchAccount(own, {
      name: 'Ada King',
      language: 'en',
      theme: 'dark',
      textSize: 'large',
      highContrast: true,
    })

    const storedUser = await prisma.db.user.findUnique({
      where: { id: stranger.userId },
    })

    expect(storedUser).toMatchObject({
      name: USER_NAME,
      language: DEFAULT_LANGUAGE,
      theme: DEFAULT_THEME,
      textSize: DEFAULT_TEXT_SIZE,
      highContrast: false,
    })
  })

  test('answers 401 to a valid token of a user that was deleted', async () => {
    const device = await registerDevice(uniqueEmail())
    await prisma.db.user.delete({ where: { id: device.userId } })

    const response = await patchAccount(device, { name: 'Ada King' })
    const read = await api.withToken(device.accessToken).get(API_ROUTES.account.root)

    expect(response.status).toBe(401)
    expect(read.status).toBe(401)
  })
})
