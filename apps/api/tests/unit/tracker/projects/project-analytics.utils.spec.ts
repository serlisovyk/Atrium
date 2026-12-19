import { describe, expect, test } from 'vitest'
import {
  toCategoryCounts,
  toCycleTime,
  toDayStart,
  toLoadRange,
  toPeriod,
  toPersonIds,
  toPriorityCounts,
  toRange,
  toThroughput,
  toWeekStart,
  toWorkload,
} from '@modules/tracker/projects/analytics/project-analytics.utils'
import { toDayOf } from '@shared/utils'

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

const OWEN = 'a1d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d12'

const ADA = 'b2e7ce4a-1c20-4a6d-9b34-4b5b1e0e6e23'

const REMOVED = 'c3f8df5b-2d31-4b7e-8c45-5c6c2f1f7f34'

function load(assigneeId: string | null, changes: object = {}) {
  return {
    assigneeId,
    openTasks: 0,
    openEstimateMinutes: 0,
    overdueTasks: 0,
    closedTasks: 0,
    ...changes,
  }
}

describe('toPeriod', () => {
  test('keeps the days, the weeks and the zone and drops the week starts', () => {
    const range = {
      from: '2026-12-07',
      to: '2026-12-11',
      weeks: 1,
      timeZone: 'UTC',
      weekStarts: ['2026-12-07'],
    }

    expect(toPeriod(range)).toEqual({
      from: '2026-12-07',
      to: '2026-12-11',
      weeks: 1,
      timeZone: 'UTC',
    })
  })
})

describe('toLoadRange', () => {
  test('starts at the first day and ends at the start of the day after the last', () => {
    const range = toLoadRange({
      from: '2026-12-07',
      to: '2026-12-11',
      weeks: 1,
      timeZone: 'Europe/Kyiv',
    })

    expect(range.today).toBe('2026-12-11')
    expect(range.closedFrom.toISOString()).toBe('2026-12-06T22:00:00.000Z')
    expect(range.closedTo.toISOString()).toBe('2026-12-11T22:00:00.000Z')
  })
})

describe('toPersonIds', () => {
  test('lists every person of the loads and of the time sums once, without the null key', () => {
    const loads = [load(OWEN), load(null), load(ADA)]

    const sums = [
      { authorId: ADA, minutes: 5 },
      { authorId: REMOVED, minutes: 10 },
    ]

    expect(toPersonIds(loads, sums).toSorted()).toEqual(
      [ADA, OWEN, REMOVED].toSorted(),
    )
  })
})

describe('toWorkload', () => {
  const names = new Map([
    [OWEN, 'Owen'],
    [ADA, 'Ada'],
  ])

  test('takes the tasks without an assignee out of the people into their own row', () => {
    const loads = [load(null, { openTasks: 4, openEstimateMinutes: 120 })]

    const { people, unassigned } = toWorkload({ loads, sums: [], names })

    expect(people).toEqual([])
    expect(unassigned).toEqual({
      openTasks: 4,
      openEstimateMinutes: 120,
      overdueTasks: 0,
      closedTasks: 0,
    })
  })

  test('answers a zero row for the unassigned tasks when there are none', () => {
    const { unassigned } = toWorkload({ loads: [], sums: [], names })

    expect(unassigned).toEqual({
      openTasks: 0,
      openEstimateMinutes: 0,
      overdueTasks: 0,
      closedTasks: 0,
    })
  })

  test('adds the logged time of a person to the row of their tasks', () => {
    const loads = [load(OWEN, { openTasks: 2, overdueTasks: 1 })]

    const sums = [{ authorId: OWEN, minutes: 90 }]

    const { people } = toWorkload({ loads, sums, names })

    expect(people).toEqual([
      {
        userId: OWEN,
        name: 'Owen',
        openTasks: 2,
        openEstimateMinutes: 0,
        overdueTasks: 1,
        closedTasks: 0,
        loggedMinutes: 90,
      },
    ])
  })

  test('lists a person who only logged time, with zero tasks, and a removed account without a name', () => {
    const sums = [{ authorId: REMOVED, minutes: 15 }]

    const { people } = toWorkload({ loads: [], sums, names })

    expect(people).toEqual([
      {
        userId: REMOVED,
        name: null,
        openTasks: 0,
        openEstimateMinutes: 0,
        overdueTasks: 0,
        closedTasks: 0,
        loggedMinutes: 15,
      },
    ])
  })

  test('sorts by open tasks, then by open estimate, both descending, then by name', () => {
    const grace = 'd4a9e06c-3e42-4c8f-9d56-6d7d3a2a8a45'

    const loads = [
      load(OWEN, { openTasks: 2, openEstimateMinutes: 30 }),
      load(ADA, { openTasks: 2, openEstimateMinutes: 90 }),
      load(grace, { openTasks: 5 }),
      load(REMOVED, { openTasks: 2, openEstimateMinutes: 30 }),
    ]

    const withGrace = new Map([...names, [grace, 'Grace']])

    const { people } = toWorkload({ loads, sums: [], names: withGrace })

    expect(people.map(({ name }) => name)).toEqual(['Grace', 'Ada', 'Owen', null])
  })
})

describe('toDayStart', () => {
  test.each([
    ['2026-12-11', 'UTC', '2026-12-11T00:00:00.000Z'],
    ['2026-12-11', 'Europe/Kyiv', '2026-12-10T22:00:00.000Z'],
    ['2026-07-11', 'Europe/Kyiv', '2026-07-10T21:00:00.000Z'],
    ['2026-12-11', 'America/Los_Angeles', '2026-12-11T08:00:00.000Z'],
    ['2026-12-11', 'Asia/Kolkata', '2026-12-10T18:30:00.000Z'],
    ['2026-03-29', 'Europe/Kyiv', '2026-03-28T22:00:00.000Z'],
    ['2026-03-30', 'Europe/Kyiv', '2026-03-29T21:00:00.000Z'],
  ])('answers the start of %s in %s as %s', (day, timeZone, expected) => {
    expect(toDayStart(day, timeZone).toISOString()).toBe(expected)
  })

  test('starts the day that toDayOf names', () => {
    const start = toDayStart('2026-12-11', 'Europe/Kyiv')

    expect(toDayOf('Europe/Kyiv')(start)).toBe('2026-12-11')
    expect(toDayOf('Europe/Kyiv')(new Date(start.getTime() - 1))).toBe('2026-12-10')
  })
})
