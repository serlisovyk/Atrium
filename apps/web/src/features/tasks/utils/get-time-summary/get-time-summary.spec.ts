import { describe, expect, test } from 'vitest'
import { FOOTER_TASK } from '../../testing'
import { getTimeSummary } from './get-time-summary'

describe('getTimeSummary', () => {
  test('compares the spent time with the estimate', () => {
    const task = { ...FOOTER_TASK, estimateMinutes: 120, spentMinutes: 30 }

    expect(getTimeSummary(task)).toEqual({
      spentMinutes: 30,
      estimateMinutes: 120,
      percent: 25,
      overrunMinutes: 0,
    })
  })

  test('fills the bar to the end on the estimate exactly, without an overrun', () => {
    const task = { ...FOOTER_TASK, estimateMinutes: 60, spentMinutes: 60 }

    expect(getTimeSummary(task)).toMatchObject({ percent: 100, overrunMinutes: 0 })
  })

  test('never fills past the end and counts the overrun', () => {
    const task = { ...FOOTER_TASK, estimateMinutes: 60, spentMinutes: 90 }

    expect(getTimeSummary(task)).toMatchObject({ percent: 100, overrunMinutes: 30 })
  })

  test('has no percent and no overrun without an estimate', () => {
    const task = { ...FOOTER_TASK, estimateMinutes: null, spentMinutes: 90 }

    expect(getTimeSummary(task)).toEqual({
      spentMinutes: 90,
      estimateMinutes: null,
      percent: null,
      overrunMinutes: 0,
    })
  })

  test('shows an empty bar for an estimate with nothing spent', () => {
    const task = { ...FOOTER_TASK, estimateMinutes: 60, spentMinutes: 0 }

    expect(getTimeSummary(task)).toMatchObject({ percent: 0, overrunMinutes: 0 })
  })
})
