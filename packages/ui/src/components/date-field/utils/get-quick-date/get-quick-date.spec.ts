import { describe, expect, test } from 'vitest'
import { getQuickDate } from './get-quick-date'

describe('getQuickDate', () => {
  test('today is the given day', () => {
    expect(getQuickDate('today', '2026-12-12')).toBe('2026-12-12')
  })

  test('tomorrow is the next day, over a year end too', () => {
    expect(getQuickDate('tomorrow', '2026-12-12')).toBe('2026-12-13')
    expect(getQuickDate('tomorrow', '2026-12-31')).toBe('2027-01-01')
  })

  test('next Monday is the first Monday after today', () => {
    expect(getQuickDate('nextMonday', '2026-12-12')).toBe('2026-12-14')
    expect(getQuickDate('nextMonday', '2026-12-13')).toBe('2026-12-14')
    expect(getQuickDate('nextMonday', '2026-12-16')).toBe('2026-12-21')
  })

  test('next Monday is a week ahead when today is Monday', () => {
    expect(getQuickDate('nextMonday', '2026-12-14')).toBe('2026-12-21')
  })

  test('in a week is seven days ahead', () => {
    expect(getQuickDate('inOneWeek', '2026-12-28')).toBe('2027-01-04')
  })
})
