import { describe, expect, test } from 'vitest'
import { getDaysLeft } from './get-days-left'

describe('getDaysLeft', () => {
  test('counts the days from today to the end date', () => {
    expect(getDaysLeft('2026-12-18', '2026-12-12')).toBe(6)
  })

  test('is zero on the end date', () => {
    expect(getDaysLeft('2026-12-18', '2026-12-18')).toBe(0)
  })

  test('is negative after the end date', () => {
    expect(getDaysLeft('2026-12-18', '2026-12-20')).toBe(-2)
  })

  test('counts across a month and a year', () => {
    expect(getDaysLeft('2027-01-02', '2026-12-30')).toBe(3)
  })
})
