import type { INestApplication } from '@nestjs/common'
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
import { db, fakePrisma, resetFakePrisma } from '@tests/support/fake-prisma'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { REGISTRATION } from '@tests/support/http/auth'
import { errorCodeOf } from '@tests/support/http/error-code'
import { userByEmail } from '@tests/support/seed/users'

let app: INestApplication
let api: ApiClient

beforeAll(async () => {
  ;({ app, api } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(() => {
  resetFakePrisma()
  resetFakeRateLimits()
})

afterEach(() => vi.useRealTimers())

describe('POST /api/v1/auth/register', () => {
  test('creates the user and answers 201 with an access token and its public fields', async () => {
    const response = await api.anonymous.post(API_ROUTES.auth.register, REGISTRATION)

    const { accessToken, user } = authResponseSchema.parse(response.body)

    expect(response.status).toBe(201)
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
    expect(response.text).not.toContain(REGISTRATION.password)
    expect(response.text).not.toContain('argon2')
  })

  test('answers the default language, theme and accessibility settings of a new account', async () => {
    const response = await api.anonymous.post(API_ROUTES.auth.register, REGISTRATION)

    expect(response.body.user).toMatchObject({
      language: 'uk',
      theme: 'system',
      textSize: 'standard',
      highContrast: false,
      underlineLinks: false,
      reduceMotion: false,
    })
  })

  test('stores a trimmed lowercase email and the hash of the password', async () => {
    const response = await api.anonymous.post(API_ROUTES.auth.register, {
      ...REGISTRATION,
      email: '  Ada@Example.COM ',
      name: '  Ada  ',
    })

    const storedUser = userByEmail(REGISTRATION.email)

    expect(response.status).toBe(201)
    expect(response.body.user).toMatchObject({
      email: REGISTRATION.email,
      name: 'Ada',
    })
    expect(storedUser?.passwordHash).toMatch(/^\$argon2id\$/)
    expect(storedUser?.passwordHash).not.toContain(REGISTRATION.password)
  })

  test('asks the database for the public fields of the user only', async () => {
    await api.anonymous.post(API_ROUTES.auth.register, REGISTRATION)

    expect(fakePrisma.user.create).toHaveBeenCalledWith(
      expect.objectContaining({
        select: {
          id: true,
          email: true,
          name: true,
          language: true,
          theme: true,
          textSize: true,
          highContrast: true,
          underlineLinks: true,
          reduceMotion: true,
          avatarFile: {
            select: { id: true, purpose: true, key: true, name: true, mime: true },
          },
        },
      }),
    )
  })

  test('answers 500 without the cause when the database fails', async () => {
    fakePrisma.user.create.mockRejectedValueOnce(new Error('connection lost'))

    const response = await api.anonymous.post(API_ROUTES.auth.register, REGISTRATION)

    expect(response.status).toBe(500)
    expect(errorCodeOf(response)).toBe('INTERNAL')
    expect(response.text).not.toContain('connection lost')
  })

  test('answers 409 with the email field when the email is taken in another case', async () => {
    await api.anonymous.post(API_ROUTES.auth.register, REGISTRATION)

    const response = await api.anonymous.post(API_ROUTES.auth.register, {
      ...REGISTRATION,
      email: 'ADA@example.com',
    })

    expect(response.status).toBe(409)
    expect(errorResponseSchema.safeParse(response.body).success).toBe(true)
    expect(response.body).toEqual({
      error: {
        code: 'CONFLICT',
        message: 'Email is already taken',
        details: { email: 'EMAIL_TAKEN' },
      },
    })
    expect(db.users.length).toBe(1)
  })

  test('answers 400 with the password field for a password of 7 characters', async () => {
    const response = await api.anonymous.post(API_ROUTES.auth.register, {
      ...REGISTRATION,
      password: 'x'.repeat(7),
    })

    expect(response.status).toBe(400)
    expect(errorCodeOf(response)).toBe('VALIDATION_FAILED')
    expect(response.body.error.details).toEqual({ password: 'TOO_SHORT' })
    expect(db.users.length).toBe(0)
  })

  test('answers 400 with every missing field', async () => {
    const response = await api.anonymous.post(API_ROUTES.auth.register, {})

    expect(response.status).toBe(400)
    expect(errorCodeOf(response)).toBe('VALIDATION_FAILED')
    expect(response.body.error.details).toEqual({
      email: 'REQUIRED',
      name: 'REQUIRED',
      password: 'REQUIRED',
    })
  })

  test('answers 400 for an email that is not an email', async () => {
    const response = await api.anonymous.post(API_ROUTES.auth.register, {
      ...REGISTRATION,
      email: 'ada',
    })

    expect(response.status).toBe(400)
    expect(response.body.error.details).toEqual({ email: 'INVALID_EMAIL' })
  })

  test('answers 400 without a body', async () => {
    const response = await api.anonymous.post(API_ROUTES.auth.register)

    expect(response.status).toBe(400)
    expect(errorCodeOf(response)).toBe('VALIDATION_FAILED')
  })

  test('ignores an id sent by the client', async () => {
    const response = await api.anonymous.post(API_ROUTES.auth.register, {
      ...REGISTRATION,
      id: 'f3d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d11',
    })

    expect(response.status).toBe(201)
    expect(response.body.user.id).not.toBe('f3d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d11')
  })
})
