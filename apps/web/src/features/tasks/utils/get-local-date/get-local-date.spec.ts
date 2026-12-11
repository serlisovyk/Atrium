import { describe, expect, test } from 'vitest'
import { getLocalDate } from './get-local-date'

describe('getLocalDate', () => {
  test('is the date of the browser, even late in the evening', () => {
    expect(getLocalDate(new Date(2026, 11, 9, 23, 30))).toBe('2026-12-09')
  })

  test('pads the month and the day', () => {
    expect(getLocalDate(new Date(2026, 0, 5))).toBe('2026-01-05')
  })
})
