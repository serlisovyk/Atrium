import { describe, expect, test } from 'vitest'
import { passwordResetLinkResponseSchema } from './password-reset-link-response.schema'

describe('passwordResetLinkResponseSchema', () => {
  test('accepts a token and an ISO expiry', () => {
    const response = { token: 'abc', expiresAt: '2026-12-06T10:00:00.000Z' }

    expect(passwordResetLinkResponseSchema.parse(response)).toEqual(response)
  })

  test.each([
    ['an empty token', { token: '', expiresAt: '2026-12-06T10:00:00.000Z' }],
    ['a missing token', { expiresAt: '2026-12-06T10:00:00.000Z' }],
    ['a date that is not ISO', { token: 'abc', expiresAt: 'tomorrow' }],
  ])('rejects %s', (_label, response) => {
    expect(passwordResetLinkResponseSchema.safeParse(response).success).toBe(false)
  })
})
