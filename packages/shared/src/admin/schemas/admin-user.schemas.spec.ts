import { describe, expect, test } from 'vitest'
import {
  adminUserParamsSchema,
  adminUserResponseSchema,
  adminUserSchema,
  adminUsersQuerySchema,
  adminUsersResponseSchema,
  banUserRequestSchema,
} from './admin-user.schemas'

const USER = {
  id: 'f3d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d11',
  email: 'ada@example.com',
  name: 'Ada Lovelace',
  avatarUrl: null,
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

const ID = 'f3d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d11'

describe('adminUserParamsSchema', () => {
  test('accepts a user id', () => {
    expect(adminUserParamsSchema.parse({ id: ID })).toEqual({ id: ID })
  })

  test.each(['42', '', 'not-a-uuid'])('rejects the id "%s"', (id) => {
    expect(adminUserParamsSchema.safeParse({ id }).success).toBe(false)
  })

  test('rejects a missing id', () => {
    expect(adminUserParamsSchema.safeParse({}).success).toBe(false)
  })
})

const BANNED_USER = {
  id: 'f3d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d11',
  email: 'ada@example.com',
  name: 'Ada Lovelace',
  avatarUrl: null,
  createdAt: '2026-12-05T10:00:00.000Z',
  bannedAt: '2026-12-06T09:30:00.000Z',
  banReason: 'Spam',
}

describe('adminUserResponseSchema', () => {
  test('wraps one account', () => {
    expect(adminUserResponseSchema.parse({ user: BANNED_USER })).toEqual({
      user: BANNED_USER,
    })
  })

  test('rejects a response without the user', () => {
    expect(adminUserResponseSchema.safeParse({}).success).toBe(false)
  })
})

describe('adminUsersQuerySchema', () => {
  test('defaults the first page of 20 accounts', () => {
    expect(adminUsersQuerySchema.parse({})).toEqual({ page: 1, pageSize: 20 })
  })

  test('reads the numbers of a query string', () => {
    const query = { searchTerm: 'ada', page: '3', pageSize: '50' }

    expect(adminUsersQuerySchema.parse(query)).toEqual({
      searchTerm: 'ada',
      page: 3,
      pageSize: 50,
    })
  })

  test('trims the search text', () => {
    expect(adminUsersQuerySchema.parse({ searchTerm: '  Ada  ' }).searchTerm).toBe(
      'Ada',
    )
  })

  test('treats a blank search text as none', () => {
    expect(
      adminUsersQuerySchema.parse({ searchTerm: '   ' }).searchTerm,
    ).toBeUndefined()
  })

  test.each([
    ['a page of 0', { page: '0' }],
    ['a page over 10000', { page: '10001' }],
    ['a fractional page', { page: '1.5' }],
    ['a page that is not a number', { page: 'abc' }],
    ['an empty page', { page: '' }],
    ['a page size of 0', { pageSize: '0' }],
    ['a page size over 100', { pageSize: '101' }],
    ['a search text over 100 characters', { searchTerm: 'x'.repeat(101) }],
  ])('rejects %s', (_label, query) => {
    expect(adminUsersQuerySchema.safeParse(query).success).toBe(false)
  })

  test.each([
    ['a page of 10000', { page: '10000' }],
    ['a page size of 100', { pageSize: '100' }],
    ['a search text of 100 characters', { searchTerm: 'x'.repeat(100) }],
  ])('accepts %s', (_label, query) => {
    expect(adminUsersQuerySchema.safeParse(query).success).toBe(true)
  })
})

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

describe('banUserRequestSchema', () => {
  test('accepts a reason', () => {
    expect(banUserRequestSchema.parse({ reason: 'Spam' })).toEqual({
      reason: 'Spam',
    })
  })

  test('trims the reason', () => {
    expect(banUserRequestSchema.parse({ reason: '  Spam  ' }).reason).toBe('Spam')
  })

  test.each([
    ['missing', {}],
    ['empty', { reason: '' }],
    ['only spaces', { reason: '   ' }],
    ['over 500 characters', { reason: 'r'.repeat(501) }],
  ])('rejects a reason that is %s', (_label, request) => {
    expect(banUserRequestSchema.safeParse(request).success).toBe(false)
  })

  test('accepts a reason of 500 characters', () => {
    const request = { reason: 'r'.repeat(500) }

    expect(banUserRequestSchema.safeParse(request).success).toBe(true)
  })
})
