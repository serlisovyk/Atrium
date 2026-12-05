import { describe, expect, test } from 'vitest'
import { registerRequestSchema, registerResponseSchema } from './register.schema'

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

describe('registerResponseSchema', () => {
  const user = {
    id: 'f3d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d11',
    email: 'ada@example.com',
    name: 'Ada Lovelace',
  }

  test('accepts a user', () => {
    expect(registerResponseSchema.parse({ user })).toEqual({ user })
  })

  test('leaves the hash out of the user', () => {
    const parsed = registerResponseSchema.parse({
      user: { ...user, passwordHash: '$argon2id$x' },
    })

    expect(Object.keys(parsed.user)).toEqual(['id', 'email', 'name'])
  })
})
