import { describe, expect, test } from 'vitest'
import { accountResponseSchema } from './account-response.schema'

describe('accountResponseSchema', () => {
  const user = {
    id: 'f3d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d11',
    email: 'ada@example.com',
    name: 'Ada Lovelace',
    language: 'en',
    theme: 'dark',
  }

  test('accepts a user', () => {
    expect(accountResponseSchema.parse({ user })).toEqual({ user })
  })

  test('leaves the hash out of the user', () => {
    const parsed = accountResponseSchema.parse({
      user: { ...user, passwordHash: '$argon2id$x' },
    })

    expect(Object.keys(parsed.user)).toEqual([
      'id',
      'email',
      'name',
      'language',
      'theme',
    ])
  })
})
