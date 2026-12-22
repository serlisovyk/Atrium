import { describe, expect, test } from 'vitest'
import {
  authResponseSchema,
  loginRequestSchema,
  meResponseSchema,
  registerRequestSchema,
} from './auth.schemas'

const VALID_REQUEST = {
  email: 'ada@example.com',
  name: 'Ada Lovelace',
  password: 'correct horse',
}

function withPasswordOfLength(length: number) {
  return { ...VALID_REQUEST, password: 'x'.repeat(length) }
}

describe('registerRequestSchema', () => {
  test('accepts a valid request unchanged', () => {
    expect(registerRequestSchema.parse(VALID_REQUEST)).toEqual(VALID_REQUEST)
  })

  test.each([
    [7, false],
    [8, true],
    [128, true],
    [129, false],
  ])('a password of %i characters is accepted: %s', (length, isAccepted) => {
    const result = registerRequestSchema.safeParse(withPasswordOfLength(length))

    expect(result.success).toBe(isAccepted)
  })

  test('keeps the spaces of a password', () => {
    const password = '  spaced out  '

    const parsed = registerRequestSchema.parse({ ...VALID_REQUEST, password })

    expect(parsed.password).toBe(password)
  })

  test('trims and lowercases the email', () => {
    const parsed = registerRequestSchema.parse({
      ...VALID_REQUEST,
      email: '  Ada.Lovelace@Example.COM  ',
    })

    expect(parsed.email).toBe('ada.lovelace@example.com')
  })

  test.each(['', 'ada', 'ada@', '@example.com', 'ada lovelace@example.com'])(
    'rejects the email "%s"',
    (email) => {
      const result = registerRequestSchema.safeParse({ ...VALID_REQUEST, email })

      expect(result.success).toBe(false)
    },
  )

  test('rejects an email over 254 characters', () => {
    const email = `${'a'.repeat(250)}@example.com`

    const result = registerRequestSchema.safeParse({ ...VALID_REQUEST, email })

    expect(result.success).toBe(false)
  })

  test('trims the name', () => {
    const parsed = registerRequestSchema.parse({
      ...VALID_REQUEST,
      name: '  Ada  ',
    })

    expect(parsed.name).toBe('Ada')
  })

  test.each([
    ['empty', ''],
    ['only spaces', '   '],
    ['over 100 characters', 'n'.repeat(101)],
  ])('rejects a name that is %s', (_label, name) => {
    const result = registerRequestSchema.safeParse({ ...VALID_REQUEST, name })

    expect(result.success).toBe(false)
  })

  test('accepts a name of 100 characters', () => {
    const result = registerRequestSchema.safeParse({
      ...VALID_REQUEST,
      name: 'n'.repeat(100),
    })

    expect(result.success).toBe(true)
  })

  test.each(['email', 'name', 'password'] as const)(
    'rejects a request without the %s',
    (field) => {
      const request = Object.fromEntries(
        Object.entries(VALID_REQUEST).filter(([key]) => key !== field),
      )

      expect(registerRequestSchema.safeParse(request).success).toBe(false)
    },
  )

  test('drops the fields a client may not send', () => {
    const parsed = registerRequestSchema.parse({
      ...VALID_REQUEST,
      id: 'f3d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d11',
    })

    expect(Object.keys(parsed).sort()).toEqual(['email', 'name', 'password'])
  })
})

const LOGIN_REQUEST = { email: 'ada@example.com', password: 'correct horse' }

describe('loginRequestSchema', () => {
  test('accepts a valid request unchanged', () => {
    expect(loginRequestSchema.parse(LOGIN_REQUEST)).toEqual(LOGIN_REQUEST)
  })

  test('trims and lowercases the email', () => {
    const parsed = loginRequestSchema.parse({
      ...LOGIN_REQUEST,
      email: '  Ada@Example.COM ',
    })

    expect(parsed.email).toBe('ada@example.com')
  })

  test.each(['', 'ada', 'ada@'])('rejects the email "%s"', (email) => {
    expect(loginRequestSchema.safeParse({ ...LOGIN_REQUEST, email }).success).toBe(
      false,
    )
  })

  test.each([
    [0, false],
    [1, true],
    [7, true],
    [128, true],
    [129, false],
  ])('a password of %i characters is accepted: %s', (length, isAccepted) => {
    const result = loginRequestSchema.safeParse({
      ...LOGIN_REQUEST,
      password: 'x'.repeat(length),
    })

    expect(result.success).toBe(isAccepted)
  })

  test('keeps the spaces of a password', () => {
    const password = '  spaced out  '

    expect(loginRequestSchema.parse({ ...LOGIN_REQUEST, password }).password).toBe(
      password,
    )
  })

  test.each(['email', 'password'] as const)(
    'rejects a request without the %s',
    (field) => {
      const request = Object.fromEntries(
        Object.entries(LOGIN_REQUEST).filter(([key]) => key !== field),
      )

      expect(loginRequestSchema.safeParse(request).success).toBe(false)
    },
  )

  test('drops the fields a client may not send', () => {
    const parsed = loginRequestSchema.parse({ ...LOGIN_REQUEST, name: 'Ada' })

    expect(Object.keys(parsed).sort()).toEqual(['email', 'password'])
  })
})

describe('authResponseSchema', () => {
  const user = {
    id: 'f3d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d11',
    email: 'ada@example.com',
    name: 'Ada Lovelace',
    avatarUrl: null,
    language: 'uk',
    theme: 'system',
    textSize: 'standard',
    highContrast: false,
    underlineLinks: false,
    reduceMotion: false,
  }

  test('accepts an access token and a user', () => {
    const response = { accessToken: 'a.b.c', user }

    expect(authResponseSchema.parse(response)).toEqual(response)
  })

  test('leaves the hash out of the user', () => {
    const parsed = authResponseSchema.parse({
      accessToken: 'a.b.c',
      user: { ...user, passwordHash: '$argon2id$x' },
      isServerAdmin: false,
    })

    expect(Object.keys(parsed.user)).toEqual([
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

  test('leaves the refresh token out of the response', () => {
    const parsed = authResponseSchema.parse({
      accessToken: 'a.b.c',
      user,
      refreshToken: 'secret',
    })

    expect(Object.keys(parsed)).toEqual(['accessToken', 'user'])
  })

  test('rejects a response without the access token', () => {
    expect(authResponseSchema.safeParse({ user }).success).toBe(false)
  })
})

describe('meResponseSchema', () => {
  const user = {
    id: 'f3d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d11',
    email: 'ada@example.com',
    name: 'Ada Lovelace',
    avatarUrl: null,
    language: 'uk',
    theme: 'system',
    textSize: 'standard',
    highContrast: false,
    underlineLinks: false,
    reduceMotion: false,
  }

  test('accepts a user and the admin flag', () => {
    expect(meResponseSchema.parse({ user, isServerAdmin: true })).toEqual({
      user,
      isServerAdmin: true,
    })
  })

  test('rejects an answer without the admin flag', () => {
    expect(meResponseSchema.safeParse({ user }).success).toBe(false)
  })

  test('leaves the hash out of the user', () => {
    const parsed = meResponseSchema.parse({
      user: { ...user, passwordHash: '$argon2id$x' },
      isServerAdmin: false,
    })

    expect(Object.keys(parsed.user)).toEqual([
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
})
