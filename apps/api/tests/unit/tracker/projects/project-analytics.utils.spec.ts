import { describe, expect, test } from 'vitest'
import {
  toCategoryCounts,
  toCycleTime,
  toPriorityCounts,
  toRange,
  toThroughput,
  toWeekStart,
} from '@modules/tracker/projects/analytics/project-analytics.utils'

describe('toWeekStart', () => {
  test.each([
    ['2026-12-07', '2026-12-07'],
    ['2026-12-09', '2026-12-07'],
    ['2026-12-13', '2026-12-07'],
    ['2026-12-14', '2026-12-14'],
    ['2027-01-01', '2026-12-28'],
  ])('puts %s in the week of %s', (day, monday) => {
    expect(toWeekStart(day)).toBe(monday)
  })
})

describe('toRange', () => {
  const sundayNight = new Date('2026-12-13T22:30:00.000Z')

  test('counts the current week and the ones before it', () => {
    const range = toRange(sundayNight, 3, 'UTC')

    expect(range).toEqual({
      from: '2026-11-23',
      to: '2026-12-13',
      weeks: 3,
      timeZone: 'UTC',
      weekStarts: ['2026-11-23', '2026-11-30', '2026-12-07'],
    })
  })

  test('is one week long for weeks=1', () => {
    expect(toRange(sundayNight, 1, 'UTC').weekStarts).toEqual(['2026-12-07'])
  })

  test('moves the day, and the week, with the time zone', () => {
    const range = toRange(sundayNight, 2, 'Europe/Kyiv')

    expect(range.to).toBe('2026-12-14')
    expect(range.weekStarts).toEqual(['2026-12-07', '2026-12-14'])
  })
})

describe('toThroughput', () => {
  test('fills the weeks without a completion with zero', () => {
    const weekStarts = ['2026-12-07', '2026-12-14', '2026-12-21']

    const rows = [{ weekStart: '2026-12-14', completed: 4 }]

    expect(toThroughput(weekStarts, rows)).toEqual([
      { weekStart: '2026-12-07', completed: 0 },
      { weekStart: '2026-12-14', completed: 4 },
      { weekStart: '2026-12-21', completed: 0 },
    ])
  })

  test('ignores a week outside the period', () => {
    const rows = [{ weekStart: '2026-11-02', completed: 9 }]

    expect(toThroughput(['2026-12-07'], rows)).toEqual([
      { weekStart: '2026-12-07', completed: 0 },
    ])
  })
})

describe('toCycleTime', () => {
  test('turns seconds into whole minutes', () => {
    const row = { tasks: 3, averageSeconds: 5430, medianSeconds: 3600 }

    expect(toCycleTime(row)).toEqual({
      tasks: 3,
      averageMinutes: 91,
      medianMinutes: 60,
    })
  })

  test('answers null for both numbers without a cycle', () => {
    const row = { tasks: 0, averageSeconds: null, medianSeconds: null }

    expect(toCycleTime(row)).toEqual({
      tasks: 0,
      averageMinutes: null,
      medianMinutes: null,
    })
  })
})

describe('toCategoryCounts', () => {
  test('sums the statuses of one category and lists all five', () => {
    const statuses = [
      { id: 'a', category: 'unstarted' },
      { id: 'b', category: 'done' },
      { id: 'c', category: 'done' },
    ] as const

    const groups = [
      { statusId: 'a', count: 2 },
      { statusId: 'b', count: 3 },
      { statusId: 'c', count: 4 },
    ]

    expect(toCategoryCounts(groups, statuses)).toEqual([
      { category: 'backlog', count: 0 },
      { category: 'unstarted', count: 2 },
      { category: 'started', count: 0 },
      { category: 'done', count: 7 },
      { category: 'canceled', count: 0 },
    ])
  })
})

describe('toPriorityCounts', () => {
  test('lists all five priorities, the absent ones with zero', () => {
    expect(toPriorityCounts([{ priority: 'high', count: 5 }])).toEqual([
      { priority: 'none', count: 0 },
      { priority: 'low', count: 0 },
      { priority: 'medium', count: 0 },
      { priority: 'high', count: 5 },
      { priority: 'urgent', count: 0 },
    ])
  })
})
