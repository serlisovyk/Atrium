import { describe, expect, test } from 'vitest'
import { inviteSchema } from './invite.schema'

const INVITE = {
  id: 'a1d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d12',
  role: 'member',
  expiresAt: '2026-12-12T10:00:00.000Z',
  maxUses: 1,
  usedCount: 0,
  createdAt: '2026-12-05T10:00:00.000Z',
  createdBy: { id: 'f3d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d11', name: 'Ada Lovelace' },
}

describe('inviteSchema', () => {
  test('accepts an invite', () => {
    expect(inviteSchema.parse(INVITE)).toEqual(INVITE)
  })

  test('accepts unlimited uses', () => {
    expect(inviteSchema.parse({ ...INVITE, maxUses: null }).maxUses).toBeNull()
  })

  test.each([
    ['owner as the role', { role: 'owner' }],
    ['an id that is not a uuid', { id: 'one' }],
    ['a date that is not ISO', { expiresAt: 'tomorrow' }],
    ['a negative count', { usedCount: -1 }],
    ['a fractional count', { usedCount: 0.5 }],
    ['zero allowed uses', { maxUses: 0 }],
  ])('rejects %s', (_label, change) => {
    expect(inviteSchema.safeParse({ ...INVITE, ...change }).success).toBe(false)
  })

  test('keeps only the public fields', () => {
    const parsed = inviteSchema.parse({
      ...INVITE,
      tokenHash: 'secret',
      token: 'secret',
      revokedAt: null,
    })

    expect(Object.keys(parsed).sort()).toEqual([
      'createdAt',
      'createdBy',
      'expiresAt',
      'id',
      'maxUses',
      'role',
      'usedCount',
    ])
  })
})
