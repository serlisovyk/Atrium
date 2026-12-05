import { describe, expect, test } from 'vitest'
import { INVITE_TOKEN_MAX_LENGTH } from '../../constants'
import { inviteTokenParamsSchema } from './invite-token-params.schema'

describe('inviteTokenParamsSchema', () => {
  test('accepts a token', () => {
    const token = 'k3Yq_9-Zx0aB'

    expect(inviteTokenParamsSchema.parse({ token })).toEqual({ token })
  })

  test('accepts a token of the longest length', () => {
    const token = 'a'.repeat(INVITE_TOKEN_MAX_LENGTH)

    expect(inviteTokenParamsSchema.safeParse({ token }).success).toBe(true)
  })

  test.each([
    ['an empty token', { token: '' }],
    ['a token that is too long', { token: 'a'.repeat(INVITE_TOKEN_MAX_LENGTH + 1) }],
    ['a missing token', {}],
  ])('rejects %s', (_label, params) => {
    expect(inviteTokenParamsSchema.safeParse(params).success).toBe(false)
  })
})
