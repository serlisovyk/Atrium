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
import {
  accountResponseSchema,
  authResponseSchema,
  errorResponseSchema,
} from '@atrium/shared'
import {
  createTestApp,
  resetFakeRateLimits,
} from '@tests/support/app/create-test-app'
import { USER_NAME } from '@tests/support/constants'
import { db, fakePrisma, resetFakePrisma } from '@tests/support/fake-prisma'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { logInUser, REGISTRATION, registerUser } from '@tests/support/http/auth'
import { errorCodeOf } from '@tests/support/http/error-code'

let app: INestApplication
let api: ApiClient

function register(email = REGISTRATION.email) {
  return registerUser(api, { ...REGISTRATION, email })
}

function callerOf(token?: string) {
  return token ? api.withToken(token) : api.anonymous
}

function userOf(id: string) {
  return db.users.find((user) => user.id === id)
}

function removeUser(id: string) {
  db.users.splice(
    db.users.findIndex((user) => user.id === id),
    1,
  )
}

async function startSession(open = () => logInUser(api)) {
  const knownSessionIds = new Set(db.refreshTokens.map((row) => row.sessionId))

  const response = await open()

  const { accessToken, user } = authResponseSchema.parse(response.body)

  const sessionId = db.refreshTokens.find(
    (row) => !knownSessionIds.has(row.sessionId),
  )?.sessionId

  return { accessToken, user, sessionId }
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
    const { accessToken, user } = await startSession(register)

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
    await startSession(register)
    const grace = await startSession(() => register('grace@example.com'))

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
    const { accessToken, user } = await startSession(register)
    removeUser(user.id)

    const response = await api.withToken(accessToken).get(API_ROUTES.account.root)

    expect(response.status).toBe(401)
  })
})

describe('PATCH /api/v1/account', () => {
  test('changes the name, the language and the theme together and answers them', async () => {
    const { accessToken, user } = await startSession(register)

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
    const { accessToken, user } = await startSession(register)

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
    const { accessToken } = await startSession(register)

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
      const { accessToken } = await startSession(register)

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
    const { accessToken } = await startSession(register)

    const response = await api
      .withToken(accessToken)
      .patch(API_ROUTES.account.root, body)

    expect(response.status).toBe(200)
    expect(response.body.user).toMatchObject(expected)
  })

  test('sends only the given fields to the database', async () => {
    const { accessToken } = await startSession(register)

    await api
      .withToken(accessToken)
      .patch(API_ROUTES.account.root, { theme: 'dark' })

    expect(fakePrisma.user.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: { theme: 'dark' } }),
    )
  })

  test('trims the name and accepts one of 1 and of 100 characters', async () => {
    const { accessToken } = await startSession(register)

    const trimmed = await api
      .withToken(accessToken)
      .patch(API_ROUTES.account.root, { name: '  Ada  ' })
    const short = await api
      .withToken(accessToken)
      .patch(API_ROUTES.account.root, { name: 'x' })
    const long = await api
      .withToken(accessToken)
      .patch(API_ROUTES.account.root, { name: 'y'.repeat(100) })

    expect(trimmed.body.user.name).toBe('Ada')
    expect([short.status, long.status]).toEqual([200, 200])
  })

  test.each(['uk', 'en'])('accepts the language "%s"', async (language) => {
    const { accessToken } = await startSession(register)

    const response = await api
      .withToken(accessToken)
      .patch(API_ROUTES.account.root, { language })

    expect(response.body.user.language).toBe(language)
  })

  test.each(['system', 'light', 'dark'])('accepts the theme "%s"', async (theme) => {
    const { accessToken } = await startSession(register)

    const response = await api
      .withToken(accessToken)
      .patch(API_ROUTES.account.root, { theme })

    expect(response.body.user.theme).toBe(theme)
  })

  test.each([
    ['name', '', 'REQUIRED'],
    ['name', '   ', 'REQUIRED'],
    ['name', 'x'.repeat(101), 'TOO_LONG'],
    ['name', 42, 'REQUIRED'],
    ['language', 'de', 'INVALID'],
    ['language', '', 'INVALID'],
    ['theme', 'blue', 'INVALID'],
    ['theme', 'Dark', 'INVALID'],
    ['textSize', 'huge', 'INVALID'],
    ['textSize', '112', 'INVALID'],
    ['highContrast', 'yes', 'REQUIRED'],
    ['underlineLinks', 1, 'REQUIRED'],
    ['reduceMotion', null, 'REQUIRED'],
  ])('answers 400 for %s %j and changes nothing', async (field, value, code) => {
    const { accessToken, user } = await startSession(register)
    const before = { ...userOf(user.id) }

    const response = await api
      .withToken(accessToken)
      .patch(API_ROUTES.account.root, { [field]: value })

    expect(response.status).toBe(400)
    expect(errorCodeOf(response)).toBe('VALIDATION_FAILED')
    expect(response.body.error.details).toEqual({ [field]: code })
    expect(errorResponseSchema.safeParse(response.body).success).toBe(true)
    expect(userOf(user.id)).toEqual(before)
  })

  test('changes nothing when one of several fields is invalid', async () => {
    const { accessToken, user } = await startSession(register)

    const response = await api
      .withToken(accessToken)
      .patch(API_ROUTES.account.root, {
        name: 'Ada King',
        theme: 'blue',
      })

    expect(response.status).toBe(400)
    expect(response.body.error.details).toEqual({ theme: 'INVALID' })
    expect(userOf(user.id)?.name).toBe(REGISTRATION.name)
  })

  test.each([
    ['an empty object', {}],
    ['only unknown fields', { nmae: 'Ada' }],
  ])('answers 400 without details for %s', async (_label, body) => {
    const { accessToken, user } = await startSession(register)
    const before = { ...userOf(user.id) }

    const response = await api
      .withToken(accessToken)
      .patch(API_ROUTES.account.root, body)

    expect(response.status).toBe(400)
    expect(errorCodeOf(response)).toBe('VALIDATION_FAILED')
    expect(response.body.error.details).toBeUndefined()
    expect(userOf(user.id)).toEqual(before)
  })

  test('answers 400 without a body', async () => {
    const { accessToken } = await startSession(register)

    const response = await api.withToken(accessToken).patch(API_ROUTES.account.root)

    expect(response.status).toBe(400)
  })

  test('ignores the email, the id and the password hash', async () => {
    const { accessToken, user } = await startSession(register)
    const hashBefore = userOf(user.id)?.passwordHash

    const response = await api
      .withToken(accessToken)
      .patch(API_ROUTES.account.root, {
        name: 'Ada King',
        email: 'grace@example.com',
        id: crypto.randomUUID(),
        passwordHash: 'x',
      })

    expect(response.status).toBe(200)
    expect(response.body.user).toMatchObject({ id: user.id, email: user.email })
    expect(userOf(user.id)?.passwordHash).toBe(hashBefore)
  })

  test('changes the row of the caller only', async () => {
    const own = await startSession(register)
    const stranger = await startSession(() => register('grace@example.com'))

    await api
      .withToken(own.accessToken)
      .patch(API_ROUTES.account.root, { name: 'Ada King', theme: 'dark' })

    expect(userOf(stranger.user.id)).toMatchObject({
      name: REGISTRATION.name,
      theme: 'system',
    })
    expect(fakePrisma.user.update).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: own.user.id } }),
    )
  })

  test.each([
    ['no token', undefined],
    ['a garbage token', 'not-a-jwt'],
  ])('answers 401 with %s and changes nothing', async (_label, token) => {
    const { user } = await startSession(register)

    const response = await callerOf(token).patch(API_ROUTES.account.root, {
      name: 'Ada King',
    })

    expect(response.status).toBe(401)
    expect(errorCodeOf(response)).toBe('UNAUTHORIZED')
    expect(userOf(user.id)?.name).toBe(REGISTRATION.name)
  })

  test('answers 401 when the user of the token no longer exists', async () => {
    const { accessToken, user } = await startSession(register)
    removeUser(user.id)

    const response = await api
      .withToken(accessToken)
      .patch(API_ROUTES.account.root, { name: 'Ada King' })

    expect(response.status).toBe(401)
    expect(errorCodeOf(response)).toBe('UNAUTHORIZED')
  })

  test('answers 500 without the cause when the database fails', async () => {
    const { accessToken, user } = await startSession(register)
    fakePrisma.user.update.mockRejectedValueOnce(new Error('connection lost'))

    const response = await api
      .withToken(accessToken)
      .patch(API_ROUTES.account.root, { name: 'Ada King' })

    expect(response.status).toBe(500)
    expect(errorCodeOf(response)).toBe('INTERNAL')
    expect(response.text).not.toContain('connection lost')
    expect(userOf(user.id)?.name).toBe(REGISTRATION.name)
  })

  test('shows the new values in the next login', async () => {
    const { accessToken } = await startSession(register)
    await api
      .withToken(accessToken)
      .patch(API_ROUTES.account.root, { language: 'en', theme: 'dark' })

    const login = await logInUser(api)

    expect(login.body.user).toMatchObject({ language: 'en', theme: 'dark' })
  })
})
