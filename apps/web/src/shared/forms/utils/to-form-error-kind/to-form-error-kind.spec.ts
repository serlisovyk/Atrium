import { describe, expect, test } from 'vitest'
import { toFormErrorKind } from './to-form-error-kind'

describe('toFormErrorKind', () => {
  test('gives bad credentials their own neutral kind', () => {
    expect(toFormErrorKind('INVALID_CREDENTIALS')).toBe('INVALID_CREDENTIALS')
  })

  test('gives the rate limit its own kind', () => {
    expect(toFormErrorKind('TOO_MANY_REQUESTS')).toBe('TOO_MANY_REQUESTS')
  })

  test('gives a write into an archived project its own kind', () => {
    expect(toFormErrorKind('PROJECT_ARCHIVED')).toBe('PROJECT_ARCHIVED')
  })

  test('gives a person who is not a guest their own kind', () => {
    expect(toFormErrorKind('NOT_A_GUEST')).toBe('NOT_A_GUEST')
  })

  test('gives a change that breaks the required statuses its own kind', () => {
    expect(toFormErrorKind('STATUS_REQUIRED')).toBe('STATUS_REQUIRED')
  })

  test('gives a task over the link limit its own kind', () => {
    expect(toFormErrorKind('TASK_LINKS_LIMIT')).toBe('TASK_LINKS_LIMIT')
  })

  test('calls every other code and a missing code a general error', () => {
    expect(toFormErrorKind('INTERNAL')).toBe('GENERAL')
    expect(toFormErrorKind('SERVICE_UNAVAILABLE')).toBe('GENERAL')
    expect(toFormErrorKind('MADE_UP')).toBe('GENERAL')
    expect(toFormErrorKind(undefined)).toBe('GENERAL')
  })
})
