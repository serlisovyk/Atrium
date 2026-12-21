import { describe, expect, test } from 'vitest'
import {
  toParentMap,
  toRolledSums,
  toSprintPeriod,
  toSprintRows,
  toSprintSums,
  toSprintTimeline,
  toSprintTimelines,
} from '@modules/tracker/projects/time-report/time-report.utils'
import {
  ADA,
  NEXT_SPRINT_ID,
  NOW,
  OWEN,
  SPRINT_ID,
  sprintMove,
  sprintRow,
  taskRow,
} from '@tests/support/domain/time-report-rows'

describe('toSprintTimeline', () => {
  test('does not let the move of a completion take the last days away', () => {
    const timeline = toSprintTimeline(
      taskRow({ id: 'a', sprintId: NEXT_SPRINT_ID }),
      [sprintMove('a', '2026-12-18', SPRINT_ID, NEXT_SPRINT_ID, true)],
    )

    expect(timeline).toEqual({ initial: SPRINT_ID, steps: [] })
  })
})

describe('toSprintTimelines', () => {
  test('gives each task the timeline of its own events and an empty one to a task with none', () => {
    const movedTask = taskRow({ id: 'moved', sprintId: NEXT_SPRINT_ID })

    const stays = taskRow({ id: 'stays', sprintId: SPRINT_ID })

    const ownMove = sprintMove('moved', '2026-12-16', SPRINT_ID, NEXT_SPRINT_ID)

    const otherMove = sprintMove('other', '2026-12-16', null, SPRINT_ID)

    const timelines = toSprintTimelines([movedTask, stays], [ownMove, otherMove])

    expect([...timelines.keys()]).toEqual(['moved', 'stays'])
    expect(timelines.get('moved')).toEqual(toSprintTimeline(movedTask, [ownMove]))
    expect(timelines.get('stays')).toEqual({ initial: SPRINT_ID, steps: [] })
  })
})

describe('toSprintPeriod', () => {
  test('is the dates of the sprint', () => {
    expect(toSprintPeriod(sprintRow(), NOW, 'UTC')).toEqual({
      from: '2026-12-14',
      to: '2026-12-18',
    })
  })

  test('ends today for an active sprint without an end date', () => {
    expect(toSprintPeriod(sprintRow({ endDate: null }), NOW, 'UTC')).toEqual({
      from: '2026-12-14',
      to: '2026-12-17',
    })
  })

  test('ends with the day of the completion for a completed sprint without an end date', () => {
    const completed = sprintRow({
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
      sprintRow({ startDate: null, endDate: null }),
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
      toSprintTimeline(taskRow({ id: 'moved', sprintId: NEXT_SPRINT_ID }), [
        sprintMove('moved', '2026-12-16', SPRINT_ID, NEXT_SPRINT_ID),
      ]),
    ],
    ['stays', toSprintTimeline(taskRow({ id: 'stays', sprintId: SPRINT_ID }), [])],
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
    ['kept', toSprintTimeline(taskRow({ id: 'kept', sprintId: SPRINT_ID }), [])],
    [
      'left',
      toSprintTimeline(taskRow({ id: 'left', sprintId: null }), [
        sprintMove('left', '2026-12-15', SPRINT_ID, null),
      ]),
    ],
    [
      'gone',
      toSprintTimeline(taskRow({ id: 'gone', sprintId: null }), [
        sprintMove('gone', '2026-12-15', SPRINT_ID, null),
      ]),
    ],
  ])

  const tasks = [
    taskRow({ id: 'kept', number: 1 }),
    taskRow({ id: 'left', number: 2 }),
    taskRow({ id: 'gone', number: 3 }),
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
