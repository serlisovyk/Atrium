import { describe, expect, test } from 'vitest'
import { adjustTimeReportPeriod } from './adjust-time-report-period'

const PERIOD = { from: '2026-12-01', to: '2026-12-14' }

describe('adjustTimeReportPeriod', () => {
  test('keeps the other end when the pair stays valid', () => {
    expect(
      adjustTimeReportPeriod(PERIOD, { field: 'from', value: '2026-12-05' }),
    ).toEqual({ from: '2026-12-05', to: '2026-12-14' })
    expect(
      adjustTimeReportPeriod(PERIOD, { field: 'to', value: '2026-12-20' }),
    ).toEqual({ from: '2026-12-01', to: '2026-12-20' })
  })

  test('moves the end to a start after it', () => {
    expect(
      adjustTimeReportPeriod(PERIOD, { field: 'from', value: '2026-12-20' }),
    ).toEqual({ from: '2026-12-20', to: '2026-12-20' })
  })

  test('moves the start to an end before it', () => {
    expect(
      adjustTimeReportPeriod(PERIOD, { field: 'to', value: '2026-11-20' }),
    ).toEqual({ from: '2026-11-20', to: '2026-11-20' })
  })

  test('pulls the other end in when the period would pass 366 days', () => {
    expect(
      adjustTimeReportPeriod(PERIOD, { field: 'from', value: '2025-01-01' }),
    ).toEqual({ from: '2025-01-01', to: '2026-01-01' })
    expect(
      adjustTimeReportPeriod(PERIOD, { field: 'to', value: '2028-01-01' }),
    ).toEqual({ from: '2027-01-01', to: '2028-01-01' })
  })

  test('accepts a period of exactly 366 days', () => {
    expect(
      adjustTimeReportPeriod(PERIOD, { field: 'to', value: '2027-12-01' }),
    ).toEqual({ from: '2026-12-01', to: '2027-12-01' })
  })
})
