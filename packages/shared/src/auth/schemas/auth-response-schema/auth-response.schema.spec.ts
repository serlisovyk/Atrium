import { describe, expect, test } from 'vitest'
import { authResponseSchema } from './auth-response.schema'

describe('authResponseSchema', () => {
  const user = {
    id: 'f3d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d11',
    email: 'ada@example.com',
    name: 'Ada Lovelace',
    language: 'uk',
    theme: 'system',
  }

  test('accepts an access token and a user', () => {
    const response = { accessToken: 'a.b.c', user }

    expect(authResponseSchema.parse(response)).toEqual(response)
  })

  test('leaves the hash out of the user', () => {
    const parsed = authResponseSchema.parse({
      accessToken: 'a.b.c',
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
