import { describe, expect, test } from 'vitest'
import { getMovedDate } from './get-moved-date'

describe('getMovedDate', () => {
  test.each([
    ['ArrowLeft', '2026-12-13'],
    ['ArrowRight', '2026-12-15'],
    ['ArrowUp', '2026-12-07'],
    ['ArrowDown', '2026-12-21'],
    ['PageUp', '2026-11-14'],
    ['PageDown', '2027-01-14'],
    ['Home', '2026-12-14'],
    ['End', '2026-12-20'],
  ])('%s from a Monday', (key, expected) => {
    expect(getMovedDate('2026-12-14', key)).toBe(expected)
  })

  test('Home and End go to the Monday and the Sunday of the week', () => {
    expect(getMovedDate('2026-12-17', 'Home')).toBe('2026-12-14')
    expect(getMovedDate('2026-12-17', 'End')).toBe('2026-12-20')
    expect(getMovedDate('2026-12-20', 'Home')).toBe('2026-12-14')
  })

  test('PageDown clamps to the end of a shorter month', () => {
    expect(getMovedDate('2026-01-31', 'PageDown')).toBe('2026-02-28')
  })

  test('is undefined for a key that does not move', () => {
    expect(getMovedDate('2026-12-14', 'a')).toBeUndefined()
    expect(getMovedDate('2026-12-14', 'Enter')).toBeUndefined()
  })
})
