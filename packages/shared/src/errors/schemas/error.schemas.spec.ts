import { describe, expect, test } from 'vitest'
import { ERROR_CODE } from '@/errors/constants'
import { errorResponseSchema, fieldErrorsSchema } from './error.schemas'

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

describe('fieldErrorsSchema', () => {
  test('accepts a record of fields and their codes', () => {
    const fieldErrors = { email: 'EMAIL_TAKEN', 'profile.name': 'REQUIRED' }

    expect(fieldErrorsSchema.parse(fieldErrors)).toEqual(fieldErrors)
  })

  test('rejects a field with a text that is not a code', () => {
    const result = fieldErrorsSchema.safeParse({ email: 'Email is already taken' })

    expect(result.success).toBe(false)
  })

  test('rejects details that are not a record', () => {
    expect(fieldErrorsSchema.safeParse('email').success).toBe(false)
    expect(fieldErrorsSchema.safeParse([{ path: 'email' }]).success).toBe(false)
    expect(fieldErrorsSchema.safeParse(undefined).success).toBe(false)
  })
})
