import { describe, expect, test } from 'vitest'
import { shiftDay } from './shift-day'

describe('shiftDay', () => {
  test('moves a day forward and back', () => {
    expect(shiftDay('2026-12-13', 1)).toBe('2026-12-14')
    expect(shiftDay('2026-12-13', -13)).toBe('2026-11-30')
  })

  test('crosses a month and a year', () => {
    expect(shiftDay('2026-12-31', 1)).toBe('2027-01-01')
    expect(shiftDay('2027-03-01', -1)).toBe('2027-02-28')
  })

  test('keeps the day for zero', () => {
    expect(shiftDay('2026-12-13', 0)).toBe('2026-12-13')
  })
})
