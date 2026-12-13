import { describe, expect, test } from 'vitest'
import { addDays, toDateOnly, toDayOf, toDayStart } from '@shared/utils'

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

describe('toDayStart', () => {
  test.each([
    ['2026-12-11', 'UTC', '2026-12-11T00:00:00.000Z'],
    ['2026-12-11', 'Europe/Kyiv', '2026-12-10T22:00:00.000Z'],
    ['2026-07-11', 'Europe/Kyiv', '2026-07-10T21:00:00.000Z'],
    ['2026-12-11', 'America/Los_Angeles', '2026-12-11T08:00:00.000Z'],
    ['2026-12-11', 'Asia/Kolkata', '2026-12-10T18:30:00.000Z'],
    ['2026-03-29', 'Europe/Kyiv', '2026-03-28T22:00:00.000Z'],
    ['2026-03-30', 'Europe/Kyiv', '2026-03-29T21:00:00.000Z'],
  ])('answers the start of %s in %s as %s', (day, timeZone, expected) => {
    expect(toDayStart(day, timeZone).toISOString()).toBe(expected)
  })

  test('starts the day that toDayOf names', () => {
    const start = toDayStart('2026-12-11', 'Europe/Kyiv')

    expect(toDayOf('Europe/Kyiv')(start)).toBe('2026-12-11')
    expect(toDayOf('Europe/Kyiv')(new Date(start.getTime() - 1))).toBe('2026-12-10')
  })
})
