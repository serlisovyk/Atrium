import { describe, expect, test } from 'vitest'
import { getWeekday } from './get-weekday'

describe('getWeekday', () => {
  test('counts the week from Monday as 0', () => {
    expect(getWeekday('2026-12-14')).toBe(0)
    expect(getWeekday('2026-12-15')).toBe(1)
    expect(getWeekday('2026-12-20')).toBe(6)
  })
})
