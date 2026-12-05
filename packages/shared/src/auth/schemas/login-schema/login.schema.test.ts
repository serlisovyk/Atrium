import { describe, expect, test } from 'vitest'
import { loginRequestSchema, loginResponseSchema } from './login.schema'

const VALID_REQUEST = { email: 'ada@example.com', password: 'correct horse' }

describe('loginRequestSchema', () => {
  test('accepts a valid request unchanged', () => {
    expect(loginRequestSchema.parse(VALID_REQUEST)).toEqual(VALID_REQUEST)
  })

  test('trims and lowercases the email', () => {
    const parsed = loginRequestSchema.parse({
      ...VALID_REQUEST,
      email: '  Ada@Example.COM ',
    })

    expect(parsed.email).toBe('ada@example.com')
  })

  test.each(['', 'ada', 'ada@'])('rejects the email "%s"', (email) => {
    expect(loginRequestSchema.safeParse({ ...VALID_REQUEST, email }).success).toBe(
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
      ...VALID_REQUEST,
      password: 'x'.repeat(length),
    })

    expect(result.success).toBe(isAccepted)
  })

  test('keeps the spaces of a password', () => {
    const password = '  spaced out  '

    expect(loginRequestSchema.parse({ ...VALID_REQUEST, password }).password).toBe(
      password,
    )
  })

  test.each(['email', 'password'] as const)(
    'rejects a request without the %s',
    (field) => {
      const request = Object.fromEntries(
        Object.entries(VALID_REQUEST).filter(([key]) => key !== field),
      )

      expect(loginRequestSchema.safeParse(request).success).toBe(false)
    },
  )

  test('drops the fields a client may not send', () => {
    const parsed = loginRequestSchema.parse({ ...VALID_REQUEST, name: 'Ada' })

    expect(Object.keys(parsed).sort()).toEqual(['email', 'password'])
  })
})

describe('loginResponseSchema', () => {
  const user = {
    id: 'f3d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d11',
    email: 'ada@example.com',
    name: 'Ada Lovelace',
  }

  test('accepts an access token and a user', () => {
    const response = { accessToken: 'a.b.c', user }

    expect(loginResponseSchema.parse(response)).toEqual(response)
  })

  test('leaves the hash out of the user', () => {
    const parsed = loginResponseSchema.parse({
      accessToken: 'a.b.c',
      user: { ...user, passwordHash: '$argon2id$x' },
    })

    expect(Object.keys(parsed.user)).toEqual(['id', 'email', 'name'])
  })

  test('rejects a response without the access token', () => {
    expect(loginResponseSchema.safeParse({ user }).success).toBe(false)
  })
})
