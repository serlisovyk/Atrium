import { describe, expect, test } from 'vitest'
import { adminUserResponseSchema } from './admin-user-response.schema'

const USER = {
  id: 'f3d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d11',
  email: 'ada@example.com',
  name: 'Ada Lovelace',
  createdAt: '2026-12-05T10:00:00.000Z',
  bannedAt: '2026-12-06T09:30:00.000Z',
  banReason: 'Spam',
}

describe('adminUserResponseSchema', () => {
  test('wraps one account', () => {
    expect(adminUserResponseSchema.parse({ user: USER })).toEqual({ user: USER })
  })

  test('rejects a response without the user', () => {
    expect(adminUserResponseSchema.safeParse({}).success).toBe(false)
  })
})
