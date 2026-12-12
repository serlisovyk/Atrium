import { describe, expect, test } from 'vitest'
import { addDays } from './add-days'

describe('addDays', () => {
  test('moves inside a month', () => {
    expect(addDays('2026-12-14', 1)).toBe('2026-12-15')
  })

  test('crosses the end of a year both ways', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2027-01-01', -1)).toBe('2026-12-31')
  })

  test('counts the 29th of a leap February', () => {
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29')
    expect(addDays('2026-02-28', 1)).toBe('2026-03-01')
  })

  test('is not shifted by the day light saving change', () => {
    expect(addDays('2026-03-28', 2)).toBe('2026-03-30')
    expect(addDays('2026-10-24', 2)).toBe('2026-10-26')
  })
})
