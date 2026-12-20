import { describe, expect, test } from 'vitest'
import { TASK_EVENT_TYPE } from '@atrium/shared'
import {
  toParentMap,
  toRolledSums,
  toSprintOn,
  toSprintPeriod,
  toSprintRows,
  toSprintSums,
  toSprintTimeline,
  toSprintTimelines,
  toTimeReport,
  toTimeReportPeople,
  toTimeReportTasks,
} from '@modules/tracker/projects/time-report/time-report.utils'
import type { ChartEvent } from '@modules/tracker/sprints/charts'
import type { SprintRow } from '@modules/tracker/sprints/sprints.types'

const SPRINT_ID = '0195d6c0-0000-7000-8000-000000000001'

const NEXT_SPRINT_ID = '0195d6c0-0000-7000-8000-000000000002'

const OWEN = '0195d6c0-0000-7000-8000-0000000000a1'

const ADA = '0195d6c0-0000-7000-8000-0000000000a2'

const NOW = new Date('2026-12-17T12:00:00.000Z')

interface TaskSeed {
  id: string
  number?: number
  estimateMinutes?: number | null
  parentId?: string | null
  sprintId?: string | null
}

function task(seed: TaskSeed) {
  const number = seed.number ?? 1

  return {
    id: seed.id,
    number,
    title: `Task ${number}`,
    estimateMinutes: seed.estimateMinutes ?? null,
    parentId: seed.parentId ?? null,
    sprintId: seed.sprintId ?? null,
  }
}

function move(
  taskId: string,
  day: string,
  before: string | null,
  after: string | null,
  isCompletionMove = false,
): ChartEvent {
  return {
    taskId,
    at: new Date(`${day}T10:00:00.000Z`),
    day,
    isCompletionMove,
    change: {
      type: TASK_EVENT_TYPE.SPRINT_CHANGED,
      before: { sprintId: before },
      after: { sprintId: after },
    },
  }
}

function sprint(changes: Partial<SprintRow> = {}): SprintRow {
  return {
    id: SPRINT_ID,
    number: 1,
    name: 'Sprint 1',
    goal: '',
    startDate: new Date('2026-12-14'),
    endDate: new Date('2026-12-18'),
    state: 'active',
    startPoints: null,
    completedPoints: null,
    createdAt: new Date('2026-12-10T00:00:00.000Z'),
    updatedAt: new Date('2026-12-10T00:00:00.000Z'),
    ...changes,
  }
}

describe('toSprintOn', () => {
  test('is the sprint of the task now when it never moved', () => {
    const timeline = toSprintTimeline(task({ id: 'a', sprintId: SPRINT_ID }), [])

    expect(toSprintOn(timeline, '2026-12-01')).toBe(SPRINT_ID)
    expect(toSprintOn(timeline, '2026-12-31')).toBe(SPRINT_ID)
  })

  test('keeps the old sprint before the day of the move and takes the new one on it', () => {
    const timeline = toSprintTimeline(task({ id: 'a', sprintId: NEXT_SPRINT_ID }), [
      move('a', '2026-12-16', SPRINT_ID, NEXT_SPRINT_ID),
    ])

    expect(toSprintOn(timeline, '2026-12-15')).toBe(SPRINT_ID)
    expect(toSprintOn(timeline, '2026-12-16')).toBe(NEXT_SPRINT_ID)
    expect(toSprintOn(timeline, '2026-12-17')).toBe(NEXT_SPRINT_ID)
  })

  test('is no sprint before the task was put into one', () => {
    const timeline = toSprintTimeline(task({ id: 'a', sprintId: SPRINT_ID }), [
      move('a', '2026-12-15', null, SPRINT_ID),
    ])

    expect(toSprintOn(timeline, '2026-12-14')).toBeNull()
    expect(toSprintOn(timeline, '2026-12-15')).toBe(SPRINT_ID)
  })

  test('follows a task that left the sprint and came back', () => {
    const timeline = toSprintTimeline(task({ id: 'a', sprintId: SPRINT_ID }), [
      move('a', '2026-12-15', SPRINT_ID, null),
      move('a', '2026-12-17', null, SPRINT_ID),
    ])

    expect(toSprintOn(timeline, '2026-12-14')).toBe(SPRINT_ID)
    expect(toSprintOn(timeline, '2026-12-15')).toBeNull()
    expect(toSprintOn(timeline, '2026-12-16')).toBeNull()
    expect(toSprintOn(timeline, '2026-12-17')).toBe(SPRINT_ID)
  })

  test('does not let the move of a completion take the last days away', () => {
    const timeline = toSprintTimeline(task({ id: 'a', sprintId: NEXT_SPRINT_ID }), [
      move('a', '2026-12-18', SPRINT_ID, NEXT_SPRINT_ID, true),
    ])

    expect(toSprintOn(timeline, '2026-12-18')).toBe(SPRINT_ID)
  })
})

describe('toSprintTimelines', () => {
  test('gives each task the timeline of its own events and an empty one to a task with none', () => {
    const moved = task({ id: 'moved', sprintId: NEXT_SPRINT_ID })

    const stays = task({ id: 'stays', sprintId: SPRINT_ID })

    const ownMove = move('moved', '2026-12-16', SPRINT_ID, NEXT_SPRINT_ID)

    const otherMove = move('other', '2026-12-16', null, SPRINT_ID)

    const timelines = toSprintTimelines([moved, stays], [ownMove, otherMove])

    expect([...timelines.keys()]).toEqual(['moved', 'stays'])
    expect(timelines.get('moved')).toEqual(toSprintTimeline(moved, [ownMove]))
    expect(timelines.get('stays')).toEqual({ initial: SPRINT_ID, steps: [] })
  })
})

describe('toSprintPeriod', () => {
  test('is the dates of the sprint', () => {
    expect(toSprintPeriod(sprint(), NOW, 'UTC')).toEqual({
      from: '2026-12-14',
      to: '2026-12-18',
    })
  })

  test('ends today for an active sprint without an end date', () => {
    expect(toSprintPeriod(sprint({ endDate: null }), NOW, 'UTC')).toEqual({
      from: '2026-12-14',
      to: '2026-12-17',
    })
  })

  test('ends with the day of the completion for a completed sprint without an end date', () => {
    const completed = sprint({
      endDate: null,
      state: 'completed',
      updatedAt: new Date('2026-12-16T23:30:00.000Z'),
    })

    expect(toSprintPeriod(completed, NOW, 'Europe/Kyiv')).toEqual({
      from: '2026-12-14',
      to: '2026-12-17',
    })
  })

  test('never ends before it starts', () => {
    const period = toSprintPeriod(
      sprint({ startDate: null, endDate: null }),
      NOW,
      'UTC',
    )

    expect(period).toEqual({ from: '2026-12-17', to: '2026-12-17' })
  })
})

describe('toParentMap', () => {
  test('maps every subtask to its parent and leaves the top-level tasks out', () => {
    const parentOf = toParentMap([
      { id: 'top', parentId: null },
      { id: 'sub', parentId: 'top' },
      { id: 'other', parentId: 'top' },
    ])

    expect(Object.fromEntries(parentOf)).toEqual({ sub: 'top', other: 'top' })
  })
})

describe('toRolledSums', () => {
  test('adds the time of a subtask to its parent, per author', () => {
    const parentOf = new Map([['sub', 'top']])

    const sums = toRolledSums(
      [
        { taskId: 'top', authorId: OWEN, minutes: 30 },
        { taskId: 'sub', authorId: OWEN, minutes: 20 },
        { taskId: 'sub', authorId: ADA, minutes: 10 },
      ],
      parentOf,
    )

    expect(sums).toHaveLength(2)
    expect(sums).toEqual(
      expect.arrayContaining([
        { taskId: 'top', authorId: OWEN, minutes: 50 },
        { taskId: 'top', authorId: ADA, minutes: 10 },
      ]),
    )
  })
})

describe('toSprintSums', () => {
  const timelines = new Map([
    [
      'moved',
      toSprintTimeline(task({ id: 'moved', sprintId: NEXT_SPRINT_ID }), [
        move('moved', '2026-12-16', SPRINT_ID, NEXT_SPRINT_ID),
      ]),
    ],
    ['stays', toSprintTimeline(task({ id: 'stays', sprintId: SPRINT_ID }), [])],
  ])

  function entry(taskId: string, date: string, minutes: number) {
    return { taskId, authorId: OWEN, date: new Date(date), minutes }
  }

  test('counts an entry by the sprint the task was in on its day', () => {
    const sums = toSprintSums({
      entries: [
        entry('moved', '2026-12-15', 40),
        entry('moved', '2026-12-16', 50),
        entry('stays', '2026-12-16', 5),
      ],
      parentOf: new Map(),
      timelines,
      sprintId: SPRINT_ID,
    })

    expect(sums).toHaveLength(2)
    expect(sums).toEqual(
      expect.arrayContaining([
        { taskId: 'moved', authorId: OWEN, minutes: 40 },
        { taskId: 'stays', authorId: OWEN, minutes: 5 },
      ]),
    )
  })

  test('reads the sprint of the parent for an entry of a subtask', () => {
    const sums = toSprintSums({
      entries: [entry('sub', '2026-12-15', 15), entry('other', '2026-12-15', 99)],
      parentOf: new Map([['sub', 'stays']]),
      timelines,
      sprintId: SPRINT_ID,
    })

    expect(sums).toEqual([{ taskId: 'stays', authorId: OWEN, minutes: 15 }])
  })
})

describe('toSprintRows', () => {
  const timelines = new Map([
    ['kept', toSprintTimeline(task({ id: 'kept', sprintId: SPRINT_ID }), [])],
    [
      'left',
      toSprintTimeline(task({ id: 'left', sprintId: null }), [
        move('left', '2026-12-15', SPRINT_ID, null),
      ]),
    ],
    [
      'gone',
      toSprintTimeline(task({ id: 'gone', sprintId: null }), [
        move('gone', '2026-12-15', SPRINT_ID, null),
      ]),
    ],
  ])

  const tasks = [
    task({ id: 'kept', number: 1 }),
    task({ id: 'left', number: 2 }),
    task({ id: 'gone', number: 3 }),
  ]

  test('lists the tasks in the sprint on its last day and the ones with time in it', () => {
    const rows = toSprintRows({
      tasks,
      sums: [{ taskId: 'left', authorId: OWEN, minutes: 10 }],
      timelines,
      sprintId: SPRINT_ID,
      lastDay: '2026-12-18',
    })

    expect(rows.map(({ id }) => id)).toEqual(['kept', 'left'])
  })
})

describe('toTimeReportTasks', () => {
  test('lists the tasks by number with the estimate against the time spent', () => {
    const rows = toTimeReportTasks(
      [
        task({ id: 'b', number: 2 }),
        task({ id: 'a', number: 1, estimateMinutes: 60 }),
        task({ id: 'c', number: 3, estimateMinutes: 90 }),
      ],
      [
        { taskId: 'a', authorId: OWEN, minutes: 80 },
        { taskId: 'a', authorId: ADA, minutes: 10 },
        { taskId: 'b', authorId: OWEN, minutes: 7 },
      ],
      'WEB',
    )

    expect(rows).toEqual([
      {
        key: 'WEB-1',
        number: 1,
        title: 'Task 1',
        estimateMinutes: 60,
        spentMinutes: 90,
        differenceMinutes: 30,
      },
      {
        key: 'WEB-2',
        number: 2,
        title: 'Task 2',
        estimateMinutes: null,
        spentMinutes: 7,
        differenceMinutes: null,
      },
      {
        key: 'WEB-3',
        number: 3,
        title: 'Task 3',
        estimateMinutes: 90,
        spentMinutes: 0,
        differenceMinutes: -90,
      },
    ])
  })
})

describe('toTimeReportPeople', () => {
  const sums = [
    { taskId: 'a', authorId: OWEN, minutes: 30 },
    { taskId: 'b', authorId: OWEN, minutes: 10 },
    { taskId: 'a', authorId: ADA, minutes: 50 },
    { taskId: 'a', authorId: 'gone', minutes: 5 },
  ]

  const names = new Map([
    [OWEN, 'Owen'],
    [ADA, 'Ada'],
  ])

  test('lists everyone, most time first, for a viewer who sees all', () => {
    const people = toTimeReportPeople(sums, names, { userId: OWEN, canSeeAll: true })

    expect(people).toEqual([
      { userId: ADA, name: 'Ada', spentMinutes: 50, taskCount: 1 },
      { userId: OWEN, name: 'Owen', spentMinutes: 40, taskCount: 2 },
      { userId: 'gone', name: null, spentMinutes: 5, taskCount: 1 },
    ])
  })

  test('counts a task once however many sums the person has on it', () => {
    const people = toTimeReportPeople(
      [
        { taskId: 'a', authorId: OWEN, minutes: 30 },
        { taskId: 'a', authorId: OWEN, minutes: 10 },
      ],
      names,
      { userId: OWEN, canSeeAll: true },
    )

    expect(people).toEqual([
      { userId: OWEN, name: 'Owen', spentMinutes: 40, taskCount: 1 },
    ])
  })

  test('lists only the row of the viewer for a viewer who does not', () => {
    const people = toTimeReportPeople(sums, names, { userId: ADA, canSeeAll: false })

    expect(people).toEqual([
      { userId: ADA, name: 'Ada', spentMinutes: 50, taskCount: 1 },
    ])
  })

  test('lists nobody for a viewer without time', () => {
    const people = toTimeReportPeople(sums, names, {
      userId: 'nobody',
      canSeeAll: false,
    })

    expect(people).toEqual([])
  })
})

describe('toTimeReport', () => {
  test('totals the team and the estimates whoever the viewer is', () => {
    const report = toTimeReport({
      period: { from: '2026-12-14', to: '2026-12-18', timeZone: 'UTC' },
      sprint: { id: SPRINT_ID, number: 1, name: 'Sprint 1' },
      projectKey: 'WEB',
      tasks: [
        task({ id: 'a', number: 1, estimateMinutes: 60 }),
        task({ id: 'b', number: 2, estimateMinutes: 30 }),
        task({ id: 'c', number: 3 }),
      ],
      sums: [
        { taskId: 'a', authorId: OWEN, minutes: 40 },
        { taskId: 'c', authorId: ADA, minutes: 25 },
      ],
      names: new Map([[ADA, 'Ada']]),
      viewer: { userId: ADA, canSeeAll: false },
    })

    expect(report.spentMinutes).toBe(65)
    expect(report.estimateMinutes).toBe(90)
    expect(report.tasks.map(({ key }) => key)).toEqual(['WEB-1', 'WEB-2', 'WEB-3'])
    expect(report.people).toEqual([
      { userId: ADA, name: 'Ada', spentMinutes: 25, taskCount: 1 },
    ])
  })

  test('is empty for no tasks and no time', () => {
    const report = toTimeReport({
      period: { from: '2026-12-14', to: '2026-12-18', timeZone: 'UTC' },
      sprint: null,
      projectKey: 'WEB',
      tasks: [],
      sums: [],
      names: new Map(),
      viewer: { userId: OWEN, canSeeAll: true },
    })

    expect(report).toMatchObject({
      spentMinutes: 0,
      estimateMinutes: 0,
      tasks: [],
      people: [],
    })
  })
})
