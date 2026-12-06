import { describe, expect, test } from 'vitest'
import { formatDate } from './format-date'

describe('formatDate', () => {
  test('writes the date in the language', () => {
    expect(formatDate('2026-12-06T09:30:00.000Z', 'en')).toBe('Dec 6, 2026')
    expect(formatDate('2026-12-06T09:30:00.000Z', 'uk')).toBe('6 груд. 2026 р.')
  })
})
