import { describe, expect, test } from 'vitest'
import { formatCalendarDate } from './format-calendar-date'

describe('formatCalendarDate', () => {
  test('writes the day, the short month and the year in Ukrainian', () => {
    expect(formatCalendarDate('2026-12-31', 'uk')).toBe('31 груд. 2026 р.')
  })

  test('writes the date in English', () => {
    expect(formatCalendarDate('2026-12-31', 'en')).toBe('Dec 31, 2026')
  })

  test('does not shift the day with the time zone', () => {
    expect(formatCalendarDate('2026-01-01', 'en')).toBe('Jan 1, 2026')
  })
})
