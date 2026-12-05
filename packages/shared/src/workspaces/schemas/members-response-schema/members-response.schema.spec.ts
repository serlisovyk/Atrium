import { describe, expect, test } from 'vitest'
import { memberResponseSchema } from '../member-response-schema'
import { membersResponseSchema } from './members-response.schema'

const MEMBER = {
  userId: 'f3d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d11',
  name: 'Ada Lovelace',
  email: 'ada@example.com',
  role: 'admin',
  joinedAt: '2026-12-05T10:00:00.000Z',
}

describe('membersResponseSchema', () => {
  test('accepts a list of members', () => {
    expect(membersResponseSchema.parse({ members: [MEMBER] })).toEqual({
      members: [MEMBER],
    })
  })

  test('accepts an empty list', () => {
    expect(membersResponseSchema.parse({ members: [] })).toEqual({ members: [] })
  })

  test('rejects a member that fails its schema', () => {
    const result = membersResponseSchema.safeParse({
      members: [{ ...MEMBER, role: 'boss' }],
    })

    expect(result.success).toBe(false)
  })
})

describe('memberResponseSchema', () => {
  test('accepts one member', () => {
    expect(memberResponseSchema.parse({ member: MEMBER })).toEqual({
      member: MEMBER,
    })
  })

  test('rejects a missing member', () => {
    expect(memberResponseSchema.safeParse({}).success).toBe(false)
  })
})
