import { describe, expect, test } from 'vitest'
import {
  memberParamsSchema,
  memberResponseSchema,
  memberSchema,
  membersResponseSchema,
  updateMemberRequestSchema,
} from './member.schemas'

const MEMBER = {
  userId: 'f3d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d11',
  name: 'Ada Lovelace',
  avatarUrl: null,
  email: 'ada@example.com',
  role: 'owner',
  joinedAt: '2026-12-05T10:00:00.000Z',
}

describe('memberSchema', () => {
  test('accepts a member', () => expect(memberSchema.parse(MEMBER)).toEqual(MEMBER))

  test('accepts every role, the owner included', () => {
    for (const role of ['owner', 'admin', 'member', 'guest']) {
      expect(memberSchema.safeParse({ ...MEMBER, role }).success).toBe(true)
    }
  })

  test.each([
    ['a user id that is not a uuid', { userId: 'ada' }],
    ['an email that is not one', { email: 'ada' }],
    ['an unknown role', { role: 'boss' }],
    ['a date that is not ISO', { joinedAt: 'yesterday' }],
  ])('rejects %s', (_label, change) => {
    expect(memberSchema.safeParse({ ...MEMBER, ...change }).success).toBe(false)
  })

  test('keeps only the public fields', () => {
    const parsed = memberSchema.parse({ ...MEMBER, passwordHash: 'secret' })

    expect(Object.keys(parsed).sort()).toEqual([
      'avatarUrl',
      'email',
      'joinedAt',
      'name',
      'role',
      'userId',
    ])
  })
})

const USER_ID = 'f3d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d11'

describe('memberParamsSchema', () => {
  test('accepts a uuid', () => {
    expect(memberParamsSchema.parse({ userId: USER_ID })).toEqual({
      userId: USER_ID,
    })
  })

  test.each([['me'], ['123'], [''], ['f3d6bd39-0b1f-4f5c-8a23']])(
    'rejects the user id %j',
    (userId) => expect(memberParamsSchema.safeParse({ userId }).success).toBe(false),
  )

  test('rejects a missing user id', () => {
    expect(memberParamsSchema.safeParse({}).success).toBe(false)
  })
})

const ADMIN_MEMBER = {
  userId: 'f3d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d11',
  name: 'Ada Lovelace',
  avatarUrl: null,
  email: 'ada@example.com',
  role: 'admin',
  joinedAt: '2026-12-05T10:00:00.000Z',
}

describe('membersResponseSchema', () => {
  test('accepts a list of members', () => {
    expect(membersResponseSchema.parse({ members: [ADMIN_MEMBER] })).toEqual({
      members: [ADMIN_MEMBER],
    })
  })

  test('accepts an empty list', () => {
    expect(membersResponseSchema.parse({ members: [] })).toEqual({ members: [] })
  })

  test('rejects a member that fails its schema', () => {
    const result = membersResponseSchema.safeParse({
      members: [{ ...ADMIN_MEMBER, role: 'boss' }],
    })

    expect(result.success).toBe(false)
  })
})

describe('memberResponseSchema', () => {
  test('accepts one member', () => {
    expect(memberResponseSchema.parse({ member: ADMIN_MEMBER })).toEqual({
      member: ADMIN_MEMBER,
    })
  })

  test('rejects a missing member', () => {
    expect(memberResponseSchema.safeParse({}).success).toBe(false)
  })
})

describe('updateMemberRequestSchema', () => {
  test.each(['admin', 'member', 'guest'])('accepts the role %s', (role) => {
    expect(updateMemberRequestSchema.parse({ role })).toEqual({ role })
  })

  test.each([
    ['owner', { role: 'owner' }],
    ['an unknown role', { role: 'superuser' }],
    ['a missing role', {}],
    ['a role of the wrong type', { role: 1 }],
  ])('rejects %s', (_label, request) => {
    expect(updateMemberRequestSchema.safeParse(request).success).toBe(false)
  })

  test('drops the fields a client may not send', () => {
    const parsed = updateMemberRequestSchema.parse({
      role: 'member',
      userId: 'f3d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d11',
    })

    expect(Object.keys(parsed)).toEqual(['role'])
  })
})
