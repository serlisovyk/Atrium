import { describe, expect, test } from 'vitest'
import { ERROR_CODE } from '@/errors/constants'
import { errorResponseSchema } from './error.schema'

describe('errorResponseSchema', () => {
  test('accepts an envelope without details', () => {
    const parsed = errorResponseSchema.parse({
      error: { code: ERROR_CODE.NOT_FOUND, message: 'Not found' },
    })

    expect(parsed.error.code).toBe('NOT_FOUND')
  })

  test('keeps the details of an envelope that has them', () => {
    const envelope = {
      error: {
        code: ERROR_CODE.VALIDATION_FAILED,
        message: 'Validation failed',
        details: [{ path: 'email', message: 'Invalid email' }],
      },
    }

    expect(errorResponseSchema.parse(envelope)).toEqual(envelope)
  })

  test('rejects an envelope without a code', () => {
    const result = errorResponseSchema.safeParse({ error: { message: 'x' } })

    expect(result.success).toBe(false)
  })

  test('rejects a payload without the error key', () => {
    const result = errorResponseSchema.safeParse({
      code: ERROR_CODE.INTERNAL,
      message: 'x',
    })

    expect(result.success).toBe(false)
  })
})
