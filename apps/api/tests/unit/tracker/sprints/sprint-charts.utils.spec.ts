import { describe, expect, test } from 'vitest'
import type { SprintState, StatusCategory, TaskEventType } from '@atrium/shared'
import {
  toBurndown,
  toIdeal,
} from '@modules/tracker/sprints/charts/sprint-charts.utils'
import type { SprintRow } from '@modules/tracker/sprints/sprints.types'
import { UNKNOWN_ID } from '@tests/support/constants'

const SPRINT_ID = UNKNOWN_ID

const STATUS_ID = '0195d6c0-0000-7000-8000-000000000003'

const NOW = new Date('2026-12-17T12:00:00.000Z')

interface SprintSeed {
  state?: SprintState
  startDate?: string
  endDate?: string | null
  startPoints?: number
  updatedAt?: string
}

interface TaskSeed {
  id: string
  points: number | null
  category: StatusCategory
  sprintId?: string | null
}

interface EventSeed {
  taskId: string
  at: string
  type: TaskEventType
  before: object | null
  after: object | null
}

function sprint(seed: SprintSeed = {}): SprintRow {
  return {
    id: SPRINT_ID,
    number: 1,
    name: 'Sprint 1',
    goal: '',
    startDate: new Date(seed.startDate ?? '2026-12-14'),
    endDate: seed.endDate === null ? null : new Date(seed.endDate ?? '2026-12-17'),
    state: seed.state ?? 'active',
    startPoints: seed.startPoints ?? 8,
    completedPoints: null,
    createdAt: new Date('2026-12-10T00:00:00.000Z'),
    updatedAt: new Date(seed.updatedAt ?? '2026-12-10T00:00:00.000Z'),
  }
}

function task(seed: TaskSeed) {
  return {
    id: seed.id,
    points: seed.points,
    sprintId: seed.sprintId === undefined ? SPRINT_ID : seed.sprintId,
    status: { category: seed.category },
  }
}

function event(seed: EventSeed) {
  const { taskId, type, before, after } = seed

  return { taskId, type, before, after, createdAt: new Date(seed.at) }
}

function status(
  taskId: string,
  at: string,
  from: StatusCategory,
  to: StatusCategory,
) {
  return event({
    taskId,
    at,
    type: 'status_changed',
    before: { statusId: STATUS_ID, category: from },
    after: { statusId: STATUS_ID, category: to },
  })
}

function moved(taskId: string, at: string, from: string | null, to: string | null) {
  return event({
    taskId,
    at,
    type: 'sprint_changed',
    before: { sprintId: from },
    after: { sprintId: to },
  })
}

function created(taskId: string, at: string) {
  return event({ taskId, at, type: 'created', before: null, after: null })
}

function burndown(
  tasks: ReturnType<typeof task>[],
  events: ReturnType<typeof event>[],
  seed: SprintSeed = {},
  timeZone = 'UTC',
) {
  return toBurndown({
    sprint: sprint(seed),
    tasks,
    events,
    timeZone,
    now: NOW,
  })
}

function lineOf(days: { remaining: number | null }[]) {
  return days.map(({ remaining }) => remaining)
}

function scopeOf(days: { scope: number | null }[]) {
  return days.map(({ scope }) => scope)
}

const FIVE = task({ id: 'a', points: 5, category: 'done' })

const THREE = task({ id: 'b', points: 3, category: 'started' })

describe('toBurndown', () => {
  test('lists the days from the start date to the end date with the ideal line', () => {
    const { sprintId, startPoints, days } = burndown([THREE], [])

    expect(sprintId).toBe(SPRINT_ID)
    expect(startPoints).toBe(8)
    expect(days.map(({ date }) => date)).toEqual([
      '2026-12-14',
      '2026-12-15',
      '2026-12-16',
      '2026-12-17',
    ])
    expect(days.map(({ ideal }) => ideal)).toEqual([6, 4, 2, 0])
  })

  test('lowers the line on the day a task is closed', () => {
    const { days } = burndown(
      [FIVE, THREE],
      [status('a', '2026-12-15T10:00:00.000Z', 'started', 'done')],
    )

    expect(lineOf(days)).toEqual([8, 3, 3, 3])
    expect(scopeOf(days)).toEqual([8, 8, 8, 8])
  })

  test('raises the line again when a task is reopened', () => {
    const reopened = task({ id: 'a', points: 5, category: 'started' })

    const { days } = burndown(
      [reopened, THREE],
      [
        status('a', '2026-12-15T10:00:00.000Z', 'started', 'done'),
        status('a', '2026-12-16T10:00:00.000Z', 'done', 'started'),
      ],
    )

    expect(lineOf(days)).toEqual([8, 3, 8, 8])
  })

  test('raises the scope when a task is added after the start', () => {
    const late = task({ id: 'c', points: 2, category: 'started' })

    const { days } = burndown(
      [THREE, late],
      [moved('c', '2026-12-16T09:00:00.000Z', null, SPRINT_ID)],
    )

    expect(scopeOf(days)).toEqual([3, 3, 5, 5])
    expect(lineOf(days)).toEqual([3, 3, 5, 5])
  })

  test('counts a task created in the sprint from the day it was created', () => {
    const late = task({ id: 'c', points: 2, category: 'started' })

    const { days } = burndown(
      [THREE, late],
      [created('c', '2026-12-16T09:00:00.000Z')],
    )

    expect(scopeOf(days)).toEqual([3, 3, 5, 5])
  })

  test('lowers the scope when a task leaves the sprint', () => {
    const left = task({ id: 'c', points: 2, category: 'started', sprintId: null })

    const { days } = burndown(
      [THREE, left],
      [moved('c', '2026-12-16T09:00:00.000Z', SPRINT_ID, null)],
    )

    expect(scopeOf(days)).toEqual([5, 5, 3, 3])
  })

  test('follows a change of the points of a task', () => {
    const grown = task({ id: 'a', points: 5, category: 'started' })

    const { days } = burndown(
      [grown],
      [
        event({
          taskId: 'a',
          at: '2026-12-15T09:00:00.000Z',
          type: 'points_changed',
          before: { points: 3 },
          after: { points: 5 },
        }),
      ],
    )

    expect(scopeOf(days)).toEqual([3, 5, 5, 5])
  })

  test('counts a task without points as zero and a canceled one as open', () => {
    const plain = task({ id: 'c', points: null, category: 'started' })
    const canceled = task({ id: 'd', points: 2, category: 'canceled' })

    const { days } = burndown([plain, canceled], [])

    expect(scopeOf(days)).toEqual([2, 2, 2, 2])
    expect(lineOf(days)).toEqual([2, 2, 2, 2])
  })

  test('puts an event on the day of the time zone of the client', () => {
    const events = [status('a', '2026-12-15T23:30:00.000Z', 'started', 'done')]

    const utc = burndown([FIVE, THREE], events)
    const kyiv = burndown([FIVE, THREE], events, {}, 'Europe/Kyiv')

    expect(lineOf(utc.days)).toEqual([8, 3, 3, 3])
    expect(lineOf(kyiv.days)).toEqual([8, 8, 3, 3])
  })

  test('leaves the days after today empty', () => {
    const { days } = burndown([THREE], [], { endDate: '2026-12-20' })

    expect(lineOf(days)).toEqual([3, 3, 3, 3, null, null, null])
    expect(scopeOf(days)).toEqual([3, 3, 3, 3, null, null, null])
  })

  test('runs past the end date up to today with a zero ideal line', () => {
    const { days } = burndown([THREE], [], { endDate: '2026-12-15' })

    expect(days.map(({ date }) => date)).toEqual([
      '2026-12-14',
      '2026-12-15',
      '2026-12-16',
      '2026-12-17',
    ])
    expect(days.map(({ ideal }) => ideal)).toEqual([4, 0, 0, 0])
    expect(lineOf(days)).toEqual([3, 3, 3, 3])
  })

  test('ends a sprint without an end date today', () => {
    const { days } = burndown([THREE], [], { endDate: null })

    expect(days).toHaveLength(4)
    expect(days.map(({ ideal }) => ideal)).toEqual([6, 4, 2, 0])
  })

  test('reads a completed sprint as it was before its open tasks moved on', () => {
    const open = task({ id: 'b', points: 3, category: 'started', sprintId: null })

    const { days } = burndown(
      [FIVE, open],
      [
        status('a', '2026-12-15T10:00:00.000Z', 'started', 'done'),
        moved('b', '2026-12-17T17:59:59.500Z', SPRINT_ID, null),
      ],
      {
        state: 'completed',
        endDate: '2026-12-19',
        updatedAt: '2026-12-17T18:00:00.000Z',
      },
    )

    expect(lineOf(days)).toEqual([8, 3, 3, 3, null, null])
    expect(scopeOf(days)).toEqual([8, 8, 8, 8, null, null])
  })

  test('counts a task a user moved out of a completed sprint before it ended', () => {
    const left = task({ id: 'b', points: 3, category: 'started', sprintId: null })

    const { days } = burndown(
      [left],
      [moved('b', '2026-12-16T09:00:00.000Z', SPRINT_ID, null)],
      { state: 'completed', updatedAt: '2026-12-17T18:00:00.000Z' },
    )

    expect(scopeOf(days)).toEqual([3, 3, 0, 0])
  })

  test('keeps a day for a sprint that starts in the future', () => {
    const { days } = burndown([THREE], [], {
      startDate: '2026-12-20',
      endDate: '2026-12-21',
    })

    expect(days.map(({ date }) => date)).toEqual(['2026-12-20', '2026-12-21'])
    expect(lineOf(days)).toEqual([null, null])
  })

  test('ignores an event that does not match its schema', () => {
    const broken = event({
      taskId: 'b',
      at: '2026-12-15T09:00:00.000Z',
      type: 'sprint_changed',
      before: { wrong: true },
      after: null,
    })

    const { days } = burndown([THREE], [broken])

    expect(scopeOf(days)).toEqual([3, 3, 3, 3])
  })
})

describe('toIdeal', () => {
  test('rounds to two decimals', () => {
    expect(toIdeal(10, 3, 0)).toBe(6.67)
  })
})
