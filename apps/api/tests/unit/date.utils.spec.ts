import { describe, expect, test } from 'vitest'
import { addDays, toDateOnly, toDayOf, toWeekStart } from '@shared/utils'

describe('toDateOnly', () => {
  test('cuts the day of a date in UTC', () => {
    expect(toDateOnly(new Date('2026-12-11T23:59:59.000Z'))).toBe('2026-12-11')
  })

  test('answers null for null', () => {
    expect(toDateOnly(null)).toBeNull()
  })
})

describe('toDayOf', () => {
  const instant = new Date('2026-12-13T22:30:00.000Z')

  test('answers the day in the time zone', () => {
    expect(toDayOf('UTC')(instant)).toBe('2026-12-13')
    expect(toDayOf('Europe/Kyiv')(instant)).toBe('2026-12-14')
    expect(toDayOf('America/Los_Angeles')(instant)).toBe('2026-12-13')
  })
})

describe('addDays', () => {
  test.each([
    ['2026-12-11', 3, '2026-12-14'],
    ['2026-12-30', 3, '2027-01-02'],
    ['2026-03-01', -1, '2026-02-28'],
    ['2026-12-11', 0, '2026-12-11'],
  ])('moves %s by %i days to %s', (day, count, expected) => {
    expect(addDays(day, count)).toBe(expected)
  })
})

describe('toWeekStart', () => {
  test.each([
    ['2026-12-07', '2026-12-07'],
    ['2026-12-09', '2026-12-07'],
    ['2026-12-13', '2026-12-07'],
    ['2026-12-14', '2026-12-14'],
    ['2027-01-01', '2026-12-28'],
  ])('puts %s in the week of %s', (day, monday) => {
    expect(toWeekStart(day)).toBe(monday)
  })
})
