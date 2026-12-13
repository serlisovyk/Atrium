import { describe, expect, test } from 'vitest'
import { ACTIVE_SPRINT } from '@features/sprints/testing'
import { SPRINT_TIME_REPORT } from '../../testing'
import { getShownDays } from './get-shown-days'

const DEFAULT_PERIOD = { from: '2026-11-14', to: '2026-12-13' }

describe('getShownDays', () => {
  test('shows the days of the address first', () => {
    const customPeriod = { from: '2026-10-01', to: '2026-10-31' }

    expect(
      getShownDays({
        customPeriod,
        sprint: ACTIVE_SPRINT,
        report: SPRINT_TIME_REPORT,
        defaultPeriod: DEFAULT_PERIOD,
      }),
    ).toEqual(customPeriod)
  })

  test('shows the period of the sprint report', () => {
    expect(
      getShownDays({
        customPeriod: null,
        sprint: ACTIVE_SPRINT,
        report: SPRINT_TIME_REPORT,
        defaultPeriod: DEFAULT_PERIOD,
      }),
    ).toEqual({ from: '2026-12-01', to: '2026-12-14' })
  })

  test('shows the dates of the sprint until its report is there', () => {
    expect(
      getShownDays({
        customPeriod: null,
        sprint: ACTIVE_SPRINT,
        report: undefined,
        defaultPeriod: DEFAULT_PERIOD,
      }),
    ).toEqual({ from: '2026-12-01', to: '2026-12-14' })
  })

  test('shows empty days for a sprint without dates and a report', () => {
    expect(
      getShownDays({
        customPeriod: null,
        sprint: { ...ACTIVE_SPRINT, startDate: null, endDate: null },
        report: undefined,
        defaultPeriod: DEFAULT_PERIOD,
      }),
    ).toEqual({ from: '', to: '' })
  })

  test('shows the default period without a sprint', () => {
    expect(
      getShownDays({
        customPeriod: null,
        sprint: null,
        report: undefined,
        defaultPeriod: DEFAULT_PERIOD,
      }),
    ).toEqual(DEFAULT_PERIOD)
  })
})
