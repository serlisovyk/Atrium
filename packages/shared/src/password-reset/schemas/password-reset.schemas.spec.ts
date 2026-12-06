import { describe, expect, test } from 'vitest'
import {
  passwordResetLinkResponseSchema,
  passwordResetStatusResponseSchema,
  resetPasswordRequestSchema,
} from './password-reset.schemas'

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

describe('resetPasswordRequestSchema', () => {
  test('accepts a password of 8 to 128 characters', () => {
    expect(resetPasswordRequestSchema.parse({ password: 'x'.repeat(8) })).toEqual({
      password: 'x'.repeat(8),
    })
    expect(
      resetPasswordRequestSchema.safeParse({ password: 'x'.repeat(128) }).success,
    ).toBe(true)
  })

  test.each([
    ['a missing password', {}],
    ['an empty password', { password: '' }],
    ['a short password', { password: 'x'.repeat(7) }],
    ['a long password', { password: 'x'.repeat(129) }],
    ['a number', { password: 12345678 }],
  ])('rejects %s', (_label, request) => {
    expect(resetPasswordRequestSchema.safeParse(request).success).toBe(false)
  })

  test('drops the fields a client may not send', () => {
    const parsed = resetPasswordRequestSchema.parse({
      password: 'x'.repeat(8),
      userId: 'f3d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d11',
    })

    expect(parsed).toEqual({ password: 'x'.repeat(8) })
  })
})
