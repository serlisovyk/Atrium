import { describe, expect, test } from 'vitest'
import { passwordResetStatusResponseSchema } from './password-reset-status-response.schema'

describe('passwordResetStatusResponseSchema', () => {
  test('accepts an ISO expiry', () => {
    const response = { expiresAt: '2026-12-06T10:00:00.000Z' }

    expect(passwordResetStatusResponseSchema.parse(response)).toEqual(response)
  })

  test('rejects a missing expiry and a date that is not ISO', () => {
    expect(passwordResetStatusResponseSchema.safeParse({}).success).toBe(false)
    expect(
      passwordResetStatusResponseSchema.safeParse({ expiresAt: 'soon' }).success,
    ).toBe(false)
  })
})
