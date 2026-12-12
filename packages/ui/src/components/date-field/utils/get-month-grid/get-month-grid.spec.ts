import { describe, expect, test } from 'vitest'
import { getMonthGrid } from './get-month-grid'

describe('getMonthGrid', () => {
  test('is six weeks of seven days', () => {
    const grid = getMonthGrid('2026-12-14')

    expect(grid).toHaveLength(6)
    expect(grid.every((week) => week.length === 7)).toBe(true)
  })

  test('starts each week on Monday', () => {
    expect(getMonthGrid('2026-12-14').map(([first]) => first)).toEqual([
      '2026-11-30',
      '2026-12-07',
      '2026-12-14',
      '2026-12-21',
      '2026-12-28',
      '2027-01-04',
    ])
  })

  test('starts the first row on the 1st when it is a Monday', () => {
    expect(getMonthGrid('2026-06-10')[0]?.[0]).toBe('2026-06-01')
  })

  test('fills the first row with the days of the previous month', () => {
    expect(getMonthGrid('2026-02-10')[0]).toEqual([
      '2026-01-26',
      '2026-01-27',
      '2026-01-28',
      '2026-01-29',
      '2026-01-30',
      '2026-01-31',
      '2026-02-01',
    ])
  })

  test('has the 29th of a leap February', () => {
    const days = getMonthGrid('2028-02-10').flat()

    expect(days).toContain('2028-02-29')
    expect(days).not.toContain('2026-02-29')
    expect(getMonthGrid('2028-02-10')[4]).toEqual([
      '2028-02-28',
      '2028-02-29',
      '2028-03-01',
      '2028-03-02',
      '2028-03-03',
      '2028-03-04',
      '2028-03-05',
    ])
  })

  test('has no 29th in a common February', () => {
    expect(getMonthGrid('2027-02-10').flat()).not.toContain('2027-02-29')
  })
})
