import { describe, expect, test } from 'vitest'
import { banUserRequestSchema } from './ban-user-request.schema'

describe('banUserRequestSchema', () => {
  test('accepts a reason', () => {
    expect(banUserRequestSchema.parse({ reason: 'Spam' })).toEqual({
      reason: 'Spam',
    })
  })

  test('trims the reason', () => {
    expect(banUserRequestSchema.parse({ reason: '  Spam  ' }).reason).toBe('Spam')
  })

  test.each([
    ['missing', {}],
    ['empty', { reason: '' }],
    ['only spaces', { reason: '   ' }],
    ['over 500 characters', { reason: 'r'.repeat(501) }],
  ])('rejects a reason that is %s', (_label, request) => {
    expect(banUserRequestSchema.safeParse(request).success).toBe(false)
  })

  test('accepts a reason of 500 characters', () => {
    const request = { reason: 'r'.repeat(500) }

    expect(banUserRequestSchema.safeParse(request).success).toBe(true)
  })
})
