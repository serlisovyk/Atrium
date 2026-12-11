import { describe, expect, test } from 'vitest'
import {
  ACTIVE_SPRINT,
  COMPLETED_SPRINT,
  FIRST_SPRINT,
} from '@features/sprints/testing'
import {
  CONTACT_TASK,
  DONE_STATUS,
  FOOTER_TASK,
  STATUSES,
  SUBTASK,
} from '@features/tasks/testing'
import { groupBacklog } from './group-backlog'

const SPRINTS = [FIRST_SPRINT, ACTIVE_SPRINT, COMPLETED_SPRINT]

describe('groupBacklog', () => {
  test('puts a group per open sprint first and the backlog last', () => {
    const groups = groupBacklog([], SPRINTS, STATUSES)

    expect(groups.map(({ sprint }) => sprint?.name ?? null)).toEqual([
      'Sprint 1',
      'Sprint 3',
      null,
    ])
  })

  test('sums the points of the tasks of a group, a task without points as zero', () => {
    const tasks = [
      { ...FOOTER_TASK, points: 3, sprintId: FIRST_SPRINT.id },
      { ...CONTACT_TASK, points: null, sprintId: FIRST_SPRINT.id },
      { ...CONTACT_TASK, id: 'x', points: 5, sprintId: FIRST_SPRINT.id },
    ]

    const [first] = groupBacklog(tasks, SPRINTS, STATUSES)

    expect(first?.tasks).toHaveLength(3)
    expect(first?.points).toBe(8)
  })

  test('leaves the closed tasks out of the backlog but not out of a sprint', () => {
    const closed = { ...FOOTER_TASK, statusId: DONE_STATUS.id, points: 2 }

    const [first, , backlog] = groupBacklog(
      [closed, { ...closed, id: 'y', sprintId: FIRST_SPRINT.id }],
      SPRINTS,
      STATUSES,
    )

    expect(first?.tasks).toHaveLength(1)
    expect(backlog?.tasks).toHaveLength(0)
  })

  test('leaves the subtasks out', () => {
    const [first] = groupBacklog(
      [{ ...SUBTASK, sprintId: FIRST_SPRINT.id }],
      SPRINTS,
      STATUSES,
    )

    expect(first?.tasks).toHaveLength(0)
  })
})
