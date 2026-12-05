import { describe, expect, test } from 'vitest'
import { createInviteRequestSchema } from './create-invite-request.schema'

describe('createInviteRequestSchema', () => {
  test('defaults to seven days and one use', () => {
    expect(createInviteRequestSchema.parse({ role: 'member' })).toEqual({
      role: 'member',
      expiresInDays: 7,
      maxUses: 1,
    })
  })

  test.each(['admin', 'member', 'guest'])('accepts the role %s', (role) => {
    expect(createInviteRequestSchema.parse({ role }).role).toBe(role)
  })

  test.each([1, 7, 30])('accepts %i days', (expiresInDays) => {
    const parsed = createInviteRequestSchema.parse({ role: 'guest', expiresInDays })

    expect(parsed.expiresInDays).toBe(expiresInDays)
  })

  test.each([1, null])('accepts maxUses %s', (maxUses) => {
    const parsed = createInviteRequestSchema.parse({ role: 'guest', maxUses })

    expect(parsed.maxUses).toBe(maxUses)
  })

  test.each([
    ['owner', { role: 'owner' }],
    ['an unknown role', { role: 'boss' }],
    ['a missing role', {}],
    ['two days', { role: 'member', expiresInDays: 2 }],
    ['zero days', { role: 'member', expiresInDays: 0 }],
    ['days as a string', { role: 'member', expiresInDays: '7' }],
    ['five uses', { role: 'member', maxUses: 5 }],
    ['zero uses', { role: 'member', maxUses: 0 }],
    ['negative uses', { role: 'member', maxUses: -1 }],
  ])('rejects %s', (_label, request) => {
    expect(createInviteRequestSchema.safeParse(request).success).toBe(false)
  })

  test('drops the fields a client may not send', () => {
    const parsed = createInviteRequestSchema.parse({
      role: 'member',
      usedCount: 9,
      tokenHash: 'abc',
      workspaceId: 'f3d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d11',
    })

    expect(Object.keys(parsed).sort()).toEqual(['expiresInDays', 'maxUses', 'role'])
  })
})
