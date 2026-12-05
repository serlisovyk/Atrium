import { describe, expect, test } from 'vitest'
import { adminUserSchema } from './admin-user.schema'

const USER = {
  id: 'f3d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d11',
  email: 'ada@example.com',
  name: 'Ada Lovelace',
  createdAt: '2026-12-05T10:00:00.000Z',
  bannedAt: null,
  banReason: null,
}

describe('adminUserSchema', () => {
  test('accepts an account that is not banned', () => {
    expect(adminUserSchema.parse(USER)).toEqual(USER)
  })

  test('accepts a banned account', () => {
    const banned = {
      ...USER,
      bannedAt: '2026-12-06T09:30:00.000Z',
      banReason: 'Spam',
    }

    expect(adminUserSchema.parse(banned)).toEqual(banned)
  })

  test('keeps only the listed fields', () => {
    const parsed = adminUserSchema.parse({ ...USER, passwordHash: '$argon2id$x' })

    expect(parsed).toEqual(USER)
  })

  test.each(['createdAt', 'bannedAt', 'banReason'])(
    'rejects an account without the %s',
    (field) => {
      expect(
        adminUserSchema.safeParse({ ...USER, [field]: undefined }).success,
      ).toBe(false)
    },
  )

  test('rejects a ban time that is not a date', () => {
    expect(
      adminUserSchema.safeParse({ ...USER, bannedAt: 'yesterday' }).success,
    ).toBe(false)
  })
})
