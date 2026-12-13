import { describe, expect, test } from 'vitest'
import { getDefaultPeriod } from './get-default-period'

describe('getDefaultPeriod', () => {
  test('is the last 30 days up to and including today', () => {
    expect(getDefaultPeriod('2026-12-13')).toEqual({
      from: '2026-11-14',
      to: '2026-12-13',
    })
  })

  test('crosses the year', () => {
    expect(getDefaultPeriod('2027-01-10')).toEqual({
      from: '2026-12-12',
      to: '2027-01-10',
    })
  })
})
