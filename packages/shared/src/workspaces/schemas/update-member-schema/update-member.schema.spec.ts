import { describe, expect, test } from 'vitest'
import { updateMemberRequestSchema } from './update-member.schema'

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
