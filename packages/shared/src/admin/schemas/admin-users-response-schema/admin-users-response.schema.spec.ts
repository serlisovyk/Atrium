import { describe, expect, test } from 'vitest'
import { adminUsersResponseSchema } from './admin-users-response.schema'

const USER = {
  id: 'f3d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d11',
  email: 'ada@example.com',
  name: 'Ada Lovelace',
  createdAt: '2026-12-05T10:00:00.000Z',
  bannedAt: null,
  banReason: null,
}

describe('adminUsersResponseSchema', () => {
  test('accepts a page of accounts', () => {
    const response = { users: [USER], total: 41, page: 2, pageSize: 20 }

    expect(adminUsersResponseSchema.parse(response)).toEqual(response)
  })

  test('accepts an empty page', () => {
    const response = { users: [], total: 0, page: 1, pageSize: 20 }

    expect(adminUsersResponseSchema.parse(response)).toEqual(response)
  })

  test('rejects a response without the total', () => {
    const response = { users: [USER], page: 1, pageSize: 20 }

    expect(adminUsersResponseSchema.safeParse(response).success).toBe(false)
  })

  test('rejects a negative total', () => {
    const response = { users: [], total: -1, page: 1, pageSize: 20 }

    expect(adminUsersResponseSchema.safeParse(response).success).toBe(false)
  })
})
