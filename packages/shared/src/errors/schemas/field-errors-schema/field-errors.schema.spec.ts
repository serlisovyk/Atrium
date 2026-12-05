import { describe, expect, test } from 'vitest'
import { fieldErrorsSchema } from './field-errors.schema'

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
