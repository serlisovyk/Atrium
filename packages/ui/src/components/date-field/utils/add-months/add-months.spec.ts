import { describe, expect, test } from 'vitest'
import { addMonths } from './add-months'

describe('addMonths', () => {
  test('keeps the day of the month', () => {
    expect(addMonths('2026-12-14', 1)).toBe('2027-01-14')
    expect(addMonths('2026-01-14', -1)).toBe('2025-12-14')
  })

  test('clamps to the last day of a shorter month', () => {
    expect(addMonths('2026-01-31', 1)).toBe('2026-02-28')
    expect(addMonths('2026-03-31', -1)).toBe('2026-02-28')
  })

  test('clamps to the 29th in a leap year', () => {
    expect(addMonths('2028-01-31', 1)).toBe('2028-02-29')
  })
})
