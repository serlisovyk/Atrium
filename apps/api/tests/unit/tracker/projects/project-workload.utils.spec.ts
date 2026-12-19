import { describe, expect, test } from 'vitest'
import {
  toLoadRange,
  toPeriod,
  toDayStart,
  toPersonIds,
  toWorkload,
} from '@modules/tracker/projects/analytics/project-workload.utils'
import { toDayOf } from '@shared/utils'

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
