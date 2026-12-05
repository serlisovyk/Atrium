import { describe, expect, test } from 'vitest'
import { memberSchema } from './member.schema'

const MEMBER = {
  userId: 'f3d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d11',
  name: 'Ada Lovelace',
  email: 'ada@example.com',
  role: 'owner',
  joinedAt: '2026-12-05T10:00:00.000Z',
}

describe('memberSchema', () => {
  test('accepts a member', () => {
    expect(memberSchema.parse(MEMBER)).toEqual(MEMBER)
  })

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
      'email',
      'joinedAt',
      'name',
      'role',
      'userId',
    ])
  })
})
