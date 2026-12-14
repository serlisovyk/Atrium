import { describe, expect, test } from 'vitest'
import { ANALYTICS, EMPTY_ANALYTICS } from '../../testing'
import { toAnalyticsFigures } from './to-analytics-figures'

describe('toAnalyticsFigures', () => {
  test('sums the three open categories into the open tasks', () => {
    expect(toAnalyticsFigures(ANALYTICS.analytics).openTasks).toBe(15)
  })

  test('takes the overdue and the logged minutes as they are', () => {
    const { overdueTasks, spentMinutes } = toAnalyticsFigures(ANALYTICS.analytics)

    expect(overdueTasks).toBe(3)
    expect(spentMinutes).toBe(1230)
  })

  test('takes the last week of the throughput as the week now', () => {
    expect(toAnalyticsFigures(ANALYTICS.analytics).completedThisWeek).toBe(3)
  })

  test('takes the cycle time with its median and the task count', () => {
    expect(toAnalyticsFigures(ANALYTICS.analytics)).toMatchObject({
      averageCycleMinutes: 2880,
      medianCycleMinutes: 1440,
      cycleTasks: 6,
    })
  })

  test('has no cycle time and no week for an empty project', () => {
    expect(toAnalyticsFigures(EMPTY_ANALYTICS.analytics)).toEqual({
      openTasks: 0,
      overdueTasks: 0,
      completedThisWeek: 0,
      averageCycleMinutes: null,
      medianCycleMinutes: null,
      cycleTasks: 0,
      spentMinutes: 0,
    })
  })

  test('counts no week completed when the period has no weeks', () => {
    const { analytics } = ANALYTICS

    expect(
      toAnalyticsFigures({ ...analytics, throughput: [] }).completedThisWeek,
    ).toBe(0)
  })
})
