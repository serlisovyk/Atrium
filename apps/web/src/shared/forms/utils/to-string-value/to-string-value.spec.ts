import { describe, expect, test } from 'vitest'
import { toStringValue } from './to-string-value'

describe('toStringValue', () => {
  test('keeps a string', () => {
    expect(toStringValue('2026-12-13')).toBe('2026-12-13')
  })

  test('is an empty string for anything else', () => {
    expect(toStringValue(undefined)).toBe('')
    expect(toStringValue(15)).toBe('')
    expect(toStringValue(['a'])).toBe('')
  })
})
