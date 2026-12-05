import { describe, expect, test } from 'vitest'
import { userSchema } from './user.schema'

const USER = {
  id: 'f3d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d11',
  email: 'ada@example.com',
  name: 'Ada Lovelace',
  language: 'uk',
  theme: 'system',
}

describe('userSchema', () => {
  test('accepts a user', () => {
    expect(userSchema.parse(USER)).toEqual(USER)
  })

  test('keeps only the public fields', () => {
    const parsed = userSchema.parse({
      ...USER,
      passwordHash: '$argon2id$x',
    })

    expect(parsed).toEqual(USER)
  })

  test('rejects an id that is not a UUID', () => {
    expect(userSchema.safeParse({ ...USER, id: '42' }).success).toBe(false)
  })

  test('rejects an email that is not an email', () => {
    expect(userSchema.safeParse({ ...USER, email: 'ada' }).success).toBe(false)
  })

  test('rejects a language outside the list', () => {
    expect(userSchema.safeParse({ ...USER, language: 'de' }).success).toBe(false)
  })

  test('rejects a theme outside the list', () => {
    expect(userSchema.safeParse({ ...USER, theme: 'blue' }).success).toBe(false)
  })

  test.each(['language', 'theme'])('rejects a user without the %s', (field) => {
    const user = { ...USER, [field]: undefined }

    expect(userSchema.safeParse(user).success).toBe(false)
  })
})
