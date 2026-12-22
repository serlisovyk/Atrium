import type { INestApplication } from '@nestjs/common'
import type { JwtService } from '@nestjs/jwt'
import { verify } from 'argon2'
import type * as argon2 from 'argon2'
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
import {
  createTestApp,
  resetFakeRateLimits,
} from '@tests/support/app/create-test-app'
import { resetFakePrisma } from '@tests/support/fake-prisma'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import {
  findRefreshCookie,
  logInUser,
  readRefreshToken,
  REGISTRATION,
} from '@tests/support/http/auth'
import { errorCodeOf } from '@tests/support/http/error-code'
import { banUser, refreshTokenOf, userByEmail } from '@tests/support/seed/users'

vi.mock('argon2', async (importOriginal) => {
  const { withCheapArgon2 } = await import('@tests/support/fakes/cheap-argon2')
  const actual = withCheapArgon2(await importOriginal<typeof argon2>())

  return { ...actual, verify: vi.fn(actual.verify) }
})

const ACCESS_TOKEN_LIFETIME_SECONDS = 900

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

describe('POST /api/v1/auth/login', () => {
  beforeEach(async () => {
    await api.anonymous.post(API_ROUTES.auth.register, REGISTRATION)
    vi.mocked(verify).mockClear()
  })

  test('answers 200 with an access token and the public fields of the user', async () => {
    const response = await api.anonymous.post(API_ROUTES.auth.login, {
      email: REGISTRATION.email,
      password: REGISTRATION.password,
    })

    const { accessToken, user } = authResponseSchema.parse(response.body)

    expect(response.status).toBe(200)
    expect(accessToken.split('.')).toHaveLength(3)
    expect(user).toMatchObject({
      email: REGISTRATION.email,
      name: REGISTRATION.name,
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
    expect(response.text).not.toContain('argon2')
  })

  test('answers the language, the theme and the accessibility settings stored on the account', async () => {
    const storedUser = userByEmail(REGISTRATION.email)

    if (storedUser) {
      Object.assign(storedUser, {
        language: 'en',
        theme: 'dark',
        textSize: 'xlarge',
        highContrast: true,
      })
    }

    const response = await api.anonymous.post(API_ROUTES.auth.login, {
      email: REGISTRATION.email,
      password: REGISTRATION.password,
    })

    expect(response.body.user).toMatchObject({
      language: 'en',
      theme: 'dark',
      textSize: 'xlarge',
      highContrast: true,
      underlineLinks: false,
    })
  })

  test('signs a token of the user id that lives 15 minutes', async () => {
    const response = await api.anonymous.post(API_ROUTES.auth.login, {
      email: REGISTRATION.email,
      password: REGISTRATION.password,
    })

    const payload = await jwtService.verifyAsync<{
      sub: string
      iat: number
      exp: number
    }>(response.body.accessToken)

    expect(payload.sub).toBe(response.body.user.id)
    expect(payload.exp - payload.iat).toBe(ACCESS_TOKEN_LIFETIME_SECONDS)
  })

  test('signs the id of the session of the new refresh token into the token', async () => {
    const response = await api.anonymous.post(API_ROUTES.auth.login, {
      email: REGISTRATION.email,
      password: REGISTRATION.password,
    })

    const payload = await jwtService.verifyAsync<{ sid: string }>(
      response.body.accessToken,
    )

    const session = refreshTokenOf(readRefreshToken(response))

    expect(payload.sid).toBe(session?.sessionId)
  })

  test('accepts the email in another case and with spaces', async () => {
    const response = await api.anonymous.post(API_ROUTES.auth.login, {
      email: '  ADA@Example.com ',
      password: REGISTRATION.password,
    })

    expect(response.status).toBe(200)
  })

  test('answers an unknown email and a wrong password with the same 401', async () => {
    const wrongPassword = await api.anonymous.post(API_ROUTES.auth.login, {
      email: REGISTRATION.email,
      password: 'wrong password',
    })
    const unknownEmail = await api.anonymous.post(API_ROUTES.auth.login, {
      email: 'nobody@example.com',
      password: REGISTRATION.password,
    })

    expect(wrongPassword.status).toBe(401)
    expect(unknownEmail.status).toBe(401)
    expect(unknownEmail.body).toEqual(wrongPassword.body)
    expect(wrongPassword.body).toEqual({
      error: { code: 'INVALID_CREDENTIALS', message: 'Invalid email or password' },
    })
    expect(errorResponseSchema.safeParse(wrongPassword.body).success).toBe(true)
  })

  test('answers a banned account the same 401 as a wrong password, with no cookie', async () => {
    const wrongPassword = await api.anonymous.post(API_ROUTES.auth.login, {
      email: REGISTRATION.email,
      password: 'wrong password',
    })
    banUser(REGISTRATION.email)

    const response = await logInUser(api)

    expect(response.status).toBe(401)
    expect(response.body).toEqual(wrongPassword.body)
    expect(findRefreshCookie(response)).toBeUndefined()
  })

  test('verifies the password of a banned account before it refuses', async () => {
    banUser(REGISTRATION.email)
    vi.mocked(verify).mockClear()

    await logInUser(api)

    expect(verify).toHaveBeenCalledTimes(1)
    expect(verify).toHaveBeenCalledWith(
      userByEmail(REGISTRATION.email)?.passwordHash,
      REGISTRATION.password,
    )
  })

  test('signs no token for a banned account', async () => {
    banUser(REGISTRATION.email)
    const signAsync = vi.spyOn(jwtService, 'signAsync')

    const response = await logInUser(api)

    expect(signAsync).not.toHaveBeenCalled()
    expect(response.body).not.toHaveProperty('accessToken')
    signAsync.mockRestore()
  })

  test('verifies a dummy argon2 hash for an unknown email', async () => {
    await api.anonymous.post(API_ROUTES.auth.login, {
      email: 'nobody@example.com',
      password: REGISTRATION.password,
    })

    expect(verify).toHaveBeenCalledTimes(1)
    expect(verify).toHaveBeenCalledWith(
      expect.stringMatching(/^\$argon2id\$/),
      REGISTRATION.password,
    )
    expect(verify).not.toHaveBeenCalledWith(
      userByEmail(REGISTRATION.email)?.passwordHash,
      expect.anything(),
    )
  })

  test('signs no token when the credentials are wrong', async () => {
    const signAsync = vi.spyOn(jwtService, 'signAsync')

    const response = await api.anonymous.post(API_ROUTES.auth.login, {
      email: REGISTRATION.email,
      password: 'wrong password',
    })

    expect(signAsync).not.toHaveBeenCalled()
    expect(response.body).not.toHaveProperty('accessToken')
    signAsync.mockRestore()
  })

  test('does not apply the registration minimum to the password', async () => {
    const response = await api.anonymous.post(API_ROUTES.auth.login, {
      email: REGISTRATION.email,
      password: 'x',
    })

    expect(response.status).toBe(401)
    expect(errorCodeOf(response)).toBe('INVALID_CREDENTIALS')
  })

  test('answers 400 with every missing field', async () => {
    const response = await api.anonymous.post(API_ROUTES.auth.login, {})

    expect(response.status).toBe(400)
    expect(errorCodeOf(response)).toBe('VALIDATION_FAILED')
    expect(response.body.error.details).toEqual({
      email: 'REQUIRED',
      password: 'REQUIRED',
    })
  })

  test('answers 400 for an empty password and an email that is not an email', async () => {
    const response = await api.anonymous.post(API_ROUTES.auth.login, {
      email: 'ada',
      password: '',
    })

    expect(response.status).toBe(400)
    expect(response.body.error.details).toEqual({
      email: 'INVALID_EMAIL',
      password: 'REQUIRED',
    })
  })
})
