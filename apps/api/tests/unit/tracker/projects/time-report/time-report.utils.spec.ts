import { describe, expect, test } from 'vitest'
import {
  toTimeReport,
  toTimeReportPeople,
  toTimeReportTasks,
} from '@modules/tracker/projects/time-report/time-report.utils'
import { PROJECT_KEY } from '@tests/support/constants'
import {
  ADA,
  OWEN,
  SPRINT_ID,
  taskRow,
} from '@tests/support/domain/time-report-rows'

describe('toTimeReportTasks', () => {
  test('lists the tasks by number with the estimate against the time spent', () => {
    const rows = toTimeReportTasks(
      [
        taskRow({ id: 'b', number: 2 }),
        taskRow({ id: 'a', number: 1, estimateMinutes: 60 }),
        taskRow({ id: 'c', number: 3, estimateMinutes: 90 }),
      ],
      [
        { taskId: 'a', authorId: OWEN, minutes: 80 },
        { taskId: 'a', authorId: ADA, minutes: 10 },
        { taskId: 'b', authorId: OWEN, minutes: 7 },
      ],
      PROJECT_KEY,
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
      projectKey: PROJECT_KEY,
      tasks: [
        taskRow({ id: 'a', number: 1, estimateMinutes: 60 }),
        taskRow({ id: 'b', number: 2, estimateMinutes: 30 }),
        taskRow({ id: 'c', number: 3 }),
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
      projectKey: PROJECT_KEY,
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
