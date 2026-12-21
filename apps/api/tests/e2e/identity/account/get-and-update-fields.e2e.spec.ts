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
import { accountResponseSchema } from '@atrium/shared'
import {
  createTestApp,
  resetFakeRateLimits,
} from '@tests/support/app/create-test-app'
import { USER_NAME } from '@tests/support/constants'
import {
  registerAccount,
  removeUser,
  startSession,
  userOf,
} from '@tests/support/domain/account'
import { resetFakePrisma } from '@tests/support/fake-prisma'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { REGISTRATION } from '@tests/support/http/auth'
import { errorCodeOf } from '@tests/support/http/error-code'

let app: INestApplication
let api: ApiClient

function callerOf(token?: string) {
  return token ? api.withToken(token) : api.anonymous
}

beforeAll(async () => {
  ;({ app, api } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(() => {
  resetFakePrisma()
  resetFakeRateLimits()
})

afterEach(() => vi.useRealTimers())

describe('GET /api/v1/account', () => {
  test('answers 200 with the public user of the token, language and theme included', async () => {
    const { accessToken, user } = await startSession(api, () => registerAccount(api))

    const response = await api.withToken(accessToken).get(API_ROUTES.account.root)

    expect(response.status).toBe(200)
    expect(accountResponseSchema.parse(response.body)).toEqual({ user })
    expect(response.body.user).toMatchObject({
      language: 'uk',
      theme: 'system',
      textSize: 'standard',
      highContrast: false,
      underlineLinks: false,
      reduceMotion: false,
    })
    expect(response.text).not.toContain('argon2')
  })

  test('answers the data of the caller, not of another user', async () => {
    await startSession(api, () => registerAccount(api))
    const grace = await startSession(api, () =>
      registerAccount(api, 'grace@example.com'),
    )

    const response = await api
      .withToken(grace.accessToken)
      .get(API_ROUTES.account.root)

    expect(response.body.user.email).toBe('grace@example.com')
  })

  test.each([
    ['no token', undefined],
    ['a garbage token', 'not-a-jwt'],
  ])('answers 401 with %s', async (_label, token) => {
    const response = await callerOf(token).get(API_ROUTES.account.root)

    expect(response.status).toBe(401)
    expect(errorCodeOf(response)).toBe('UNAUTHORIZED')
  })

  test('answers 401 when the user of the token no longer exists', async () => {
    const { accessToken, user } = await startSession(api, () => registerAccount(api))
    removeUser(user.id)

    const response = await api.withToken(accessToken).get(API_ROUTES.account.root)

    expect(response.status).toBe(401)
  })
})

describe('PATCH /api/v1/account', () => {
  test('changes the name, the language and the theme together and answers them', async () => {
    const { accessToken, user } = await startSession(api, () => registerAccount(api))

    const response = await api
      .withToken(accessToken)
      .patch(API_ROUTES.account.root, {
        name: 'Ada King',
        language: 'en',
        theme: 'dark',
      })

    expect(response.status).toBe(200)
    expect(accountResponseSchema.parse(response.body)).toEqual({
      user: { ...user, name: 'Ada King', language: 'en', theme: 'dark' },
    })
    expect(userOf(user.id)).toMatchObject({
      name: 'Ada King',
      language: 'en',
      theme: 'dark',
    })
  })

  test('changes the accessibility settings and answers them', async () => {
    const { accessToken, user } = await startSession(api, () => registerAccount(api))

    const response = await api
      .withToken(accessToken)
      .patch(API_ROUTES.account.root, {
        textSize: 'large',
        highContrast: true,
        underlineLinks: true,
        reduceMotion: true,
      })

    expect(response.status).toBe(200)
    expect(accountResponseSchema.parse(response.body)).toEqual({
      user: {
        ...user,
        textSize: 'large',
        highContrast: true,
        underlineLinks: true,
        reduceMotion: true,
      },
    })
    expect(userOf(user.id)).toMatchObject({
      textSize: 'large',
      highContrast: true,
      underlineLinks: true,
      reduceMotion: true,
    })
  })

  test('puts the accessibility settings back and keeps the rest', async () => {
    const { accessToken } = await startSession(api, () => registerAccount(api))

    await api
      .withToken(accessToken)
      .patch(API_ROUTES.account.root, { textSize: 'xlarge', highContrast: true })

    const response = await api
      .withToken(accessToken)
      .patch(API_ROUTES.account.root, {
        textSize: 'standard',
        highContrast: false,
      })

    expect(response.body.user).toMatchObject({
      name: REGISTRATION.name,
      textSize: 'standard',
      highContrast: false,
    })
  })

  test.each(['standard', 'large', 'xlarge'])(
    'accepts the text size "%s"',
    async (textSize) => {
      const { accessToken } = await startSession(api, () => registerAccount(api))

      const response = await api
        .withToken(accessToken)
        .patch(API_ROUTES.account.root, { textSize })

      expect(response.body.user.textSize).toBe(textSize)
    },
  )

  test.each([
    [{ name: 'Ada King' }, { name: 'Ada King', language: 'uk', theme: 'system' }],
    [{ language: 'en' }, { name: USER_NAME, language: 'en', theme: 'system' }],
    [{ theme: 'light' }, { name: USER_NAME, language: 'uk', theme: 'light' }],
  ])('leaves the other fields as they were for %o', async (body, expected) => {
    const { accessToken } = await startSession(api, () => registerAccount(api))

    const response = await api
      .withToken(accessToken)
      .patch(API_ROUTES.account.root, body)

    expect(response.status).toBe(200)
    expect(response.body.user).toMatchObject(expected)
  })
})
