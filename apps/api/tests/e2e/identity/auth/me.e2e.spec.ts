import type { INestApplication } from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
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
  authResponseSchema,
  errorResponseSchema,
  meResponseSchema,
} from '@atrium/shared'
import {
  createTestApp,
  resetFakeRateLimits,
} from '@tests/support/app/create-test-app'
import { SESSION_ID } from '@tests/support/constants'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import { REGISTRATION } from '@tests/support/http/auth'
import { errorCodeOf } from '@tests/support/http/error-code'
import { LOGIN_PATH, ME_PATH, REGISTER_PATH } from '@tests/support/paths/auth'
import { banUser } from '@tests/support/seed/users'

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

describe('GET /api/v1/auth/me', () => {
  async function logInTo(target: App) {
    await request(target).post(REGISTER_PATH).send(REGISTRATION)

    const response = await request(target)
      .post(LOGIN_PATH)
      .send({ email: REGISTRATION.email, password: REGISTRATION.password })

    return authResponseSchema.parse(response.body)
  }

  function logIn() {
    return logInTo(server)
  }

  function getMe(authorization?: string) {
    const call = request(server).get(ME_PATH)

    return authorization ? call.set('Authorization', authorization) : call
  }

  async function signToken(
    payload: object,
    options?: Parameters<JwtService['signAsync']>[1],
  ) {
    const token = await jwtService.signAsync(payload, options)

    return `Bearer ${token}`
  }

  test('answers 200 with the user of the access token', async () => {
    const { accessToken, user } = await logIn()

    const response = await getMe(`Bearer ${accessToken}`)

    expect(response.status).toBe(200)
    expect(meResponseSchema.parse(response.body)).toEqual({
      user,
      isServerAdmin: false,
    })
    expect(Object.keys(response.body.user)).toEqual([
      'id',
      'email',
      'name',
      'language',
      'theme',
      'textSize',
      'highContrast',
      'underlineLinks',
      'reduceMotion',
    ])
  })

  test('answers isServerAdmin true for the account of ADMIN_EMAILS', async () => {
    const adminApp = await createTestApp({
      config: { 'auth.adminEmails': [REGISTRATION.email] },
    })
    const { accessToken } = await logInTo(adminApp.server)

    const response = await request(adminApp.server)
      .get(ME_PATH)
      .set('Authorization', `Bearer ${accessToken}`)

    await adminApp.app.close()

    expect(response.status).toBe(200)
    expect(response.body.isServerAdmin).toBe(true)
  })

  test('answers isServerAdmin true for an account of a list of several emails', async () => {
    const adminApp = await createTestApp({
      config: { 'auth.adminEmails': ['admin@example.com', REGISTRATION.email] },
    })
    const { accessToken } = await logInTo(adminApp.server)

    const response = await request(adminApp.server)
      .get(ME_PATH)
      .set('Authorization', `Bearer ${accessToken}`)

    await adminApp.app.close()

    expect(response.body.isServerAdmin).toBe(true)
  })

  test('answers isServerAdmin false for the others when ADMIN_EMAILS names another', async () => {
    const adminApp = await createTestApp({
      config: { 'auth.adminEmails': ['admin@example.com'] },
    })
    const { accessToken } = await logInTo(adminApp.server)

    const response = await request(adminApp.server)
      .get(ME_PATH)
      .set('Authorization', `Bearer ${accessToken}`)

    await adminApp.app.close()

    expect(response.body.isServerAdmin).toBe(false)
  })

  test('takes the Bearer scheme in any letter case', async () => {
    const { accessToken } = await logIn()

    const response = await getMe(`bearer ${accessToken}`)

    expect(response.status).toBe(200)
  })

  test('answers 401 UNAUTHORIZED without a token', async () => {
    const response = await getMe()

    expect(response.status).toBe(401)
    expect(response.body).toEqual({
      error: { code: 'UNAUTHORIZED', message: expect.any(String) },
    })
    expect(errorResponseSchema.safeParse(response.body).success).toBe(true)
  })

  test.each([
    ['a garbage token', 'Bearer not-a-jwt'],
    ['another scheme', 'Basic dXNlcjpwYXNz'],
    ['no scheme', 'abc.def.ghi'],
    ['no token', 'Bearer'],
    ['two tokens', 'Bearer a.b.c d.e.f'],
  ])('answers 401 with %s', async (_label, authorization) => {
    const response = await getMe(authorization)

    expect(response.status).toBe(401)
    expect(errorCodeOf(response)).toBe('UNAUTHORIZED')
  })

  test('answers 401 with an expired token', async () => {
    const { user } = await logIn()

    const response = await getMe(
      await signToken({ sub: user.id, sid: SESSION_ID }, { expiresIn: -10 }),
    )

    expect(response.status).toBe(401)
    expect(errorCodeOf(response)).toBe('UNAUTHORIZED')
  })

  test('answers 401 with a token signed with another secret', async () => {
    const { user } = await logIn()
    const forged = new JwtService({
      secret: 'another-secret-of-at-least-32-characters',
    })
    const token = await forged.signAsync({ sub: user.id, sid: SESSION_ID })

    const response = await getMe(`Bearer ${token}`)

    expect(response.status).toBe(401)
  })

  test('answers 401 with a token signed with another algorithm', async () => {
    const { user } = await logIn()

    const response = await getMe(
      await signToken({ sub: user.id, sid: SESSION_ID }, { algorithm: 'HS512' }),
    )

    expect(response.status).toBe(401)
  })

  test.each([
    ['no subject', { sid: SESSION_ID }],
    ['a subject that is not a user id', { sub: 'admin', sid: SESSION_ID }],
  ])('answers 401 with a token with %s', async (_label, payload) => {
    const response = await getMe(await signToken(payload))

    expect(response.status).toBe(401)
  })

  test.each([
    ['no session id', undefined],
    ['a session id that is not an id', 'admin'],
  ])('answers 401 for a token of a real user with %s', async (_label, sid) => {
    const { user } = await logIn()

    const response = await getMe(await signToken({ sub: user.id, sid }))

    expect(response.status).toBe(401)
    expect(errorCodeOf(response)).toBe('UNAUTHORIZED')
  })

  test('does not tell a missing token from a bad one', async () => {
    const missing = await getMe()
    const malformed = await getMe('Bearer not-a-jwt')

    expect(missing.body).toEqual(malformed.body)
  })

  test('answers 401 when the user of a valid token was deleted', async () => {
    const { accessToken } = await logIn()
    db.users.length = 0

    const response = await getMe(`Bearer ${accessToken}`)

    expect(response.status).toBe(401)
    expect(errorCodeOf(response)).toBe('UNAUTHORIZED')
  })

  test('answers 401 for a valid token of a banned account', async () => {
    const { accessToken } = await logIn()
    banUser(REGISTRATION.email)

    const response = await getMe(`Bearer ${accessToken}`)

    expect(response.status).toBe(401)
    expect(errorCodeOf(response)).toBe('UNAUTHORIZED')
  })

  test('keeps the public routes open without a token', async () => {
    const hello = await request(server).get('/api/v1')
    const register = await request(server)
      .post(REGISTER_PATH)
      .send({ ...REGISTRATION, email: 'grace@example.com' })
    const login = await request(server)
      .post(LOGIN_PATH)
      .send({ email: 'nobody@example.com', password: 'x' })

    expect(hello.status).toBe(200)
    expect(register.status).toBe(201)
    expect(login.status).toBe(401)
    expect(errorCodeOf(login)).toBe('INVALID_CREDENTIALS')
  })
})
