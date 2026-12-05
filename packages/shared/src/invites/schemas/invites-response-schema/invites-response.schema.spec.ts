import { describe, expect, test } from 'vitest'
import { createInviteResponseSchema } from '../create-invite-response-schema'
import { invitesResponseSchema } from './invites-response.schema'

const INVITE = {
  id: 'a1d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d12',
  role: 'guest',
  expiresAt: '2026-12-12T10:00:00.000Z',
  maxUses: null,
  usedCount: 2,
  createdAt: '2026-12-05T10:00:00.000Z',
  createdBy: { id: 'f3d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d11', name: 'Ada Lovelace' },
}

describe('invitesResponseSchema', () => {
  test('accepts a list and an empty list', () => {
    expect(invitesResponseSchema.parse({ invites: [INVITE] })).toEqual({
      invites: [INVITE],
    })
    expect(invitesResponseSchema.parse({ invites: [] })).toEqual({ invites: [] })
  })

  test('rejects an invite that fails its schema', () => {
    const result = invitesResponseSchema.safeParse({
      invites: [{ ...INVITE, role: 'owner' }],
    })

    expect(result.success).toBe(false)
  })
})

describe('createInviteResponseSchema', () => {
  test('accepts an invite with its token', () => {
    expect(
      createInviteResponseSchema.parse({ invite: INVITE, token: 'abc' }),
    ).toEqual({ invite: INVITE, token: 'abc' })
  })

  test.each([
    ['a missing token', { invite: INVITE }],
    ['an empty token', { invite: INVITE, token: '' }],
    ['a missing invite', { token: 'abc' }],
  ])('rejects %s', (_label, response) => {
    expect(createInviteResponseSchema.safeParse(response).success).toBe(false)
  })
})
