import { describe, expect, test } from 'vitest'
import { formatDate } from './format-date'

describe('formatDate', () => {
  const SHORT = { day: 'numeric', month: 'short', year: 'numeric' } as const

  test('formats in Ukrainian', () => {
    expect(formatDate('2026-12-14', 'uk', SHORT)).toBe('14 груд. 2026 р.')
  })

  test('formats in English', () => {
    expect(formatDate('2026-12-14', 'en', SHORT)).toBe('Dec 14, 2026')
  })

  test('formats the day that was given, whatever the time of day or zone', () => {
    expect(formatDate('2026-01-01', 'en', SHORT)).toBe('Jan 1, 2026')
    expect(formatDate('2026-12-31', 'en', SHORT)).toBe('Dec 31, 2026')
  })

  test('names the month', () => {
    expect(formatDate('2026-12-14', 'uk', { month: 'long', year: 'numeric' })).toBe(
      'грудень 2026 р.',
    )
  })
})
