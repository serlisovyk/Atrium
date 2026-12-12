import { describe, expect, test } from 'vitest'
import { toIsoDate } from './to-iso-date'

describe('toIsoDate', () => {
  test('writes the UTC calendar date with padding', () => {
    expect(toIsoDate(new Date(Date.UTC(2026, 0, 5)))).toBe('2026-01-05')
  })

  test('keeps a four-digit year', () => {
    expect(toIsoDate(new Date(Date.UTC(999, 5, 1)))).toBe('0999-06-01')
  })
})
