import { describe, expect, test } from 'vitest'
import { toFormErrorKind } from './to-form-error-kind'

describe('toFormErrorKind', () => {
  test('gives bad credentials their own neutral kind', () => {
    expect(toFormErrorKind('INVALID_CREDENTIALS')).toBe('INVALID_CREDENTIALS')
  })

  test('gives the rate limit its own kind', () => {
    expect(toFormErrorKind('TOO_MANY_REQUESTS')).toBe('TOO_MANY_REQUESTS')
  })

  test('calls every other code and a missing code a general error', () => {
    expect(toFormErrorKind('INTERNAL')).toBe('GENERAL')
    expect(toFormErrorKind('SERVICE_UNAVAILABLE')).toBe('GENERAL')
    expect(toFormErrorKind('MADE_UP')).toBe('GENERAL')
    expect(toFormErrorKind(undefined)).toBe('GENERAL')
  })
})
