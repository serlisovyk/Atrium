import type { INestApplication } from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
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
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { logInUser, REGISTRATION, registerUser } from '@tests/support/http/auth'
import { errorCodeOf } from '@tests/support/http/error-code'
import { banUser } from '@tests/support/seed/users'

let app: INestApplication
let jwtService: JwtService
let api: ApiClient

beforeAll(async () => {
  ;({ app, jwtService, api } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(() => {
  resetFakePrisma()
  resetFakeRateLimits()
})

afterEach(() => vi.useRealTimers())

describe('GET /api/v1/auth/me', () => {
  async function logInTo(target: ApiClient) {
    await registerUser(target)

    const response = await logInUser(target)

    return authResponseSchema.parse(response.body)
  }

  async function signToken(
    payload: object,
    options?: Parameters<JwtService['signAsync']>[1],
  ) {
    return jwtService.signAsync(payload, options)
  }

  test('answers 200 with the user of the access token', async () => {
    const { accessToken, user } = await logInTo(api)

    const response = await api.withToken(accessToken).get(API_ROUTES.auth.me)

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
      'avatarUrl',
    ])
  })

  test('answers isServerAdmin true for the account of ADMIN_EMAILS', async () => {
    const adminApp = await createTestApp({
      adminEmails: [REGISTRATION.email],
    })
    const { accessToken } = await logInTo(adminApp.api)

    const response = await adminApp.api
      .withToken(accessToken)
      .get(API_ROUTES.auth.me)

    await adminApp.app.close()

    expect(response.status).toBe(200)
    expect(response.body.isServerAdmin).toBe(true)
  })

  test('answers isServerAdmin true for an account of a list of several emails', async () => {
    const adminApp = await createTestApp({
      config: { 'auth.adminEmails': ['admin@example.com', REGISTRATION.email] },
    })
    const { accessToken } = await logInTo(adminApp.api)

    const response = await adminApp.api
      .withToken(accessToken)
      .get(API_ROUTES.auth.me)

    await adminApp.app.close()

    expect(response.body.isServerAdmin).toBe(true)
  })

  test('answers isServerAdmin false for the others when ADMIN_EMAILS names another', async () => {
    const adminApp = await createTestApp({
      config: { 'auth.adminEmails': ['admin@example.com'] },
    })
    const { accessToken } = await logInTo(adminApp.api)

    const response = await adminApp.api
      .withToken(accessToken)
      .get(API_ROUTES.auth.me)

    await adminApp.app.close()

    expect(response.body.isServerAdmin).toBe(false)
  })

  test('takes the Bearer scheme in any letter case', async () => {
    const { accessToken } = await logInTo(api)

    const response = await api
      .withAuthorization(`bearer ${accessToken}`)
      .get(API_ROUTES.auth.me)

    expect(response.status).toBe(200)
  })

  test('answers 401 UNAUTHORIZED without a token', async () => {
    const response = await api.anonymous.get(API_ROUTES.auth.me)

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
    const response = await api
      .withAuthorization(authorization)
      .get(API_ROUTES.auth.me)

    expect(response.status).toBe(401)
    expect(errorCodeOf(response)).toBe('UNAUTHORIZED')
  })

  test('answers 401 with an expired token', async () => {
    const { user } = await logInTo(api)

    const response = await api
      .withToken(
        await signToken({ sub: user.id, sid: SESSION_ID }, { expiresIn: -10 }),
      )
      .get(API_ROUTES.auth.me)

    expect(response.status).toBe(401)
    expect(errorCodeOf(response)).toBe('UNAUTHORIZED')
  })

  test('answers 401 with a token signed with another secret', async () => {
    const { user } = await logInTo(api)
    const forged = new JwtService({
      secret: 'another-secret-of-at-least-32-characters',
    })
    const token = await forged.signAsync({ sub: user.id, sid: SESSION_ID })

    const response = await api.withToken(token).get(API_ROUTES.auth.me)

    expect(response.status).toBe(401)
  })

  test('answers 401 with a token signed with another algorithm', async () => {
    const { user } = await logInTo(api)

    const response = await api
      .withToken(
        await signToken({ sub: user.id, sid: SESSION_ID }, { algorithm: 'HS512' }),
      )
      .get(API_ROUTES.auth.me)

    expect(response.status).toBe(401)
  })

  test.each([
    ['no subject', { sid: SESSION_ID }],
    ['a subject that is not a user id', { sub: 'admin', sid: SESSION_ID }],
  ])('answers 401 with a token with %s', async (_label, payload) => {
    const response = await api
      .withToken(await signToken(payload))
      .get(API_ROUTES.auth.me)

    expect(response.status).toBe(401)
  })

  test.each([
    ['no session id', undefined],
    ['a session id that is not an id', 'admin'],
  ])('answers 401 for a token of a real user with %s', async (_label, sid) => {
    const { user } = await logInTo(api)

    const response = await api
      .withToken(await signToken({ sub: user.id, sid }))
      .get(API_ROUTES.auth.me)

    expect(response.status).toBe(401)
    expect(errorCodeOf(response)).toBe('UNAUTHORIZED')
  })

  test('does not tell a missing token from a bad one', async () => {
    const missing = await api.anonymous.get(API_ROUTES.auth.me)
    const malformed = await api.withToken('not-a-jwt').get(API_ROUTES.auth.me)

    expect(missing.body).toEqual(malformed.body)
  })

  test('answers 401 when the user of a valid token was deleted', async () => {
    const { accessToken } = await logInTo(api)
    db.users.length = 0

    const response = await api.withToken(accessToken).get(API_ROUTES.auth.me)

    expect(response.status).toBe(401)
    expect(errorCodeOf(response)).toBe('UNAUTHORIZED')
  })

  test('answers 401 for a valid token of a banned account', async () => {
    const { accessToken } = await logInTo(api)
    banUser(REGISTRATION.email)

    const response = await api.withToken(accessToken).get(API_ROUTES.auth.me)

    expect(response.status).toBe(401)
    expect(errorCodeOf(response)).toBe('UNAUTHORIZED')
  })

  test('keeps the public routes open without a token', async () => {
    const hello = await api.anonymous.get(API_ROUTES.root)
    const register = await api.anonymous.post(API_ROUTES.auth.register, {
      ...REGISTRATION,
      email: 'grace@example.com',
    })
    const login = await api.anonymous.post(API_ROUTES.auth.login, {
      email: 'nobody@example.com',
      password: 'x',
    })

    expect(hello.status).toBe(200)
    expect(register.status).toBe(201)
    expect(login.status).toBe(401)
    expect(errorCodeOf(login)).toBe('INVALID_CREDENTIALS')
  })
})
