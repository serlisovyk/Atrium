import { describe, expect, test } from 'vitest'
import { resetPasswordRequestSchema } from './reset-password-request.schema'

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
