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

const REFRESH_PATH = '/api/v1/auth/refresh'

const PASSWORD_PATH = '/api/v1/account/password'

const LOGOUT_ALL_PATH = '/api/v1/account/logout-all'

const PASSWORD = 'correct horse battery'

const NEW_PASSWORD = 'battery staple correct'

const EMAIL_DOMAIN = '@account-integration.test'

const REFRESH_COOKIE_NAME = 'atrium_refresh'

const CLEARED_COOKIE_PATTERN = /^atrium_refresh=;/

const throttlerStorage = new ThrottlerStorageService()

let app: INestApplication
let prisma: PrismaService
let server: App

interface Device {
  userId: string
  accessToken: string
  refreshToken: string
}

function uniqueEmail() {
  return `${crypto.randomUUID()}${EMAIL_DOMAIN}`
}

function readRefreshToken(response: request.Response) {
  const cookies = response.get('Set-Cookie') ?? []

  const cookie = cookies.find((item) => item.startsWith(`${REFRESH_COOKIE_NAME}=`))

  const token = cookie?.split(';')[0]?.slice(REFRESH_COOKIE_NAME.length + 1)

  if (!token) throw new Error('The response sets no refresh cookie')

  return token
}

function openDevice(response: request.Response): Device {
  const { accessToken, user } = authResponseSchema.parse(response.body)

  return { userId: user.id, accessToken, refreshToken: readRefreshToken(response) }
}

async function registerDevice(email: string) {
  const response = await request(server)
    .post(REGISTER_PATH)
    .send({ email, name: 'Ada Lovelace', password: PASSWORD })

  return openDevice(response)
}

async function logInDevice(email: string, password = PASSWORD) {
  const response = await request(server).post(LOGIN_PATH).send({ email, password })

  return openDevice(response)
}

function refreshWith(token: string) {
  return request(server)
    .post(REFRESH_PATH)
    .set('Cookie', `${REFRESH_COOKIE_NAME}=${token}`)
}

function changePassword({ accessToken }: Device, body: object) {
  return request(server)
    .post(PASSWORD_PATH)
    .set('Authorization', `Bearer ${accessToken}`)
    .send(body)
}

function countSessions(userId: string) {
  return prisma.refreshToken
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
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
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

describe('POST /api/v1/account/password on PostgreSQL', () => {
  test('closes the refresh tokens of the other device and keeps the own one', async () => {
    const { own, other } = await twoDevices()

    const response = await changePassword(own, {
      currentPassword: PASSWORD,
      newPassword: NEW_PASSWORD,
    })

    const ownRefresh = await refreshWith(own.refreshToken)
    const otherRefresh = await refreshWith(other.refreshToken)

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

    const stored = await prisma.user.findUnique({ where: { email } })
    const withNew = await request(server)
      .post(LOGIN_PATH)
      .send({ email, password: NEW_PASSWORD })
    const withOld = await request(server)
      .post(LOGIN_PATH)
      .send({ email, password: PASSWORD })

    expect(stored?.passwordHash).toMatch(/^\$argon2id\$/)
    expect(stored?.passwordHash).not.toContain(NEW_PASSWORD)
    expect(withNew.status).toBe(200)
    expect(withOld.status).toBe(401)
  })

  test('keeps the password and every session when the current password is wrong', async () => {
    const { email, own, other } = await twoDevices()
    const before = await prisma.user.findUnique({ where: { email } })

    const response = await changePassword(own, {
      currentPassword: 'wrong password',
      newPassword: NEW_PASSWORD,
    })

    const after = await prisma.user.findUnique({ where: { email } })
    const otherRefresh = await refreshWith(other.refreshToken)

    expect(response.status).toBe(400)
    expect(response.body.error.details).toEqual({
      currentPassword: 'WRONG_PASSWORD',
    })
    expect(after?.passwordHash).toBe(before?.passwordHash)
    expect(otherRefresh.status).toBe(200)
  })

  test('survives a rotation of the own session: the new access token still names it', async () => {
    const { own, other } = await twoDevices()
    const refreshed = openDevice(await refreshWith(own.refreshToken))

    const response = await changePassword(refreshed, {
      currentPassword: PASSWORD,
      newPassword: NEW_PASSWORD,
    })

    const ownRefresh = await refreshWith(refreshed.refreshToken)
    const otherRefresh = await refreshWith(other.refreshToken)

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

    const strangerRefresh = await refreshWith(stranger.refreshToken)

    expect(strangerRefresh.status).toBe(200)
  })
})

describe('POST /api/v1/account/logout-all on PostgreSQL', () => {
  test('closes every session, the own one included, and clears the cookie', async () => {
    const { own, other } = await twoDevices()

    const response = await request(server)
      .post(LOGOUT_ALL_PATH)
      .set('Authorization', `Bearer ${own.accessToken}`)

    const ownRefresh = await refreshWith(own.refreshToken)
    const otherRefresh = await refreshWith(other.refreshToken)

    expect(response.status).toBe(204)
    expect(response.get('Set-Cookie')?.[0]).toMatch(CLEARED_COOKIE_PATTERN)
    expect(ownRefresh.status).toBe(401)
    expect(otherRefresh.status).toBe(401)
    expect(await countSessions(own.userId)).toBe(0)
  })

  test('leaves the sessions of other users alone', async () => {
    const { own } = await twoDevices()
    const stranger = await registerDevice(uniqueEmail())

    await request(server)
      .post(LOGOUT_ALL_PATH)
      .set('Authorization', `Bearer ${own.accessToken}`)

    const strangerRefresh = await refreshWith(stranger.refreshToken)

    expect(strangerRefresh.status).toBe(200)
  })
})

describe('GET and PATCH /api/v1/account on PostgreSQL', () => {
  const ACCOUNT_PATH = '/api/v1/account'

  function patchAccount({ accessToken }: Device, body: object) {
    return request(server)
      .patch(ACCOUNT_PATH)
      .set('Authorization', `Bearer ${accessToken}`)
      .send(body)
  }

  test('reads the name, the language and the theme of the caller, with the defaults for a new account', async () => {
    const { accessToken, userId } = await registerDevice(uniqueEmail())

    const response = await request(server)
      .get(ACCOUNT_PATH)
      .set('Authorization', `Bearer ${accessToken}`)

    expect(response.status).toBe(200)
    expect(response.body.user).toMatchObject({
      id: userId,
      name: 'Ada Lovelace',
      language: DEFAULT_LANGUAGE,
      theme: DEFAULT_THEME,
    })
  })

  test('stores the change, and the next login and refresh answer it', async () => {
    const email = uniqueEmail()
    const device = await registerDevice(email)

    const response = await patchAccount(device, {
      name: 'Ada King',
      language: 'en',
      theme: 'dark',
    })

    const stored = await prisma.user.findUnique({ where: { id: device.userId } })

    const login = await request(server)
      .post(LOGIN_PATH)
      .send({ email, password: PASSWORD })

    const refresh = await refreshWith(device.refreshToken)

    const expected = { name: 'Ada King', language: 'en', theme: 'dark' }

    expect(response.status).toBe(200)
    expect(response.body.user).toMatchObject(expected)
    expect(stored).toMatchObject(expected)
    expect(login.body.user).toMatchObject(expected)
    expect(refresh.body.user).toMatchObject(expected)
  })

  test('changes one field and keeps the rest', async () => {
    const device = await registerDevice(uniqueEmail())

    await patchAccount(device, { theme: 'light' })

    const stored = await prisma.user.findUnique({ where: { id: device.userId } })

    expect(stored).toMatchObject({
      name: 'Ada Lovelace',
      language: DEFAULT_LANGUAGE,
      theme: 'light',
    })
  })

  test('leaves the account of another user alone', async () => {
    const own = await registerDevice(uniqueEmail())
    const stranger = await registerDevice(uniqueEmail())

    await patchAccount(own, { name: 'Ada King', language: 'en', theme: 'dark' })

    const stored = await prisma.user.findUnique({
      where: { id: stranger.userId },
    })

    expect(stored).toMatchObject({
      name: 'Ada Lovelace',
      language: DEFAULT_LANGUAGE,
      theme: DEFAULT_THEME,
    })
  })

  test('answers 401 to a valid token of a user that was deleted', async () => {
    const device = await registerDevice(uniqueEmail())
    await prisma.user.delete({ where: { id: device.userId } })

    const response = await patchAccount(device, { name: 'Ada King' })
    const read = await request(server)
      .get(ACCOUNT_PATH)
      .set('Authorization', `Bearer ${device.accessToken}`)

    expect(response.status).toBe(401)
    expect(read.status).toBe(401)
  })
})
