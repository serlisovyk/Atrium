import { describe, expect, test } from 'vitest'
import { isTimeReportPeriod } from './is-time-report-period'

describe('isTimeReportPeriod', () => {
  test.each([
    ['2026-12-01', '2026-12-01'],
    ['2026-12-01', '2026-12-31'],
    ['2026-01-01', '2027-01-01'],
    ['2028-01-01', '2028-12-31'],
  ])('accepts %s to %s', (from, to) => {
    expect(isTimeReportPeriod({ from, to })).toBe(true)
  })

  test.each([
    ['2026-12-02', '2026-12-01'],
    ['2026-01-01', '2027-01-02'],
    ['2028-01-01', '2029-01-01'],
  ])('rejects %s to %s', (from, to) => {
    expect(isTimeReportPeriod({ from, to })).toBe(false)
  })
})
