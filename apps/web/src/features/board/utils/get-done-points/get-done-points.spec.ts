import { describe, expect, test } from 'vitest'
import {
  CONTACT_TASK,
  DONE_STATUS,
  FOOTER_TASK,
  STATUSES,
  SUBTASK,
} from '@features/tasks/testing'
import { getDonePoints } from './get-done-points'

const DONE_TASK = { ...FOOTER_TASK, statusId: DONE_STATUS.id, points: 3 }

describe('getDonePoints', () => {
  test('sums the points of the done tasks', () => {
    const tasks = [DONE_TASK, { ...DONE_TASK, id: 'x', points: 2 }]

    expect(getDonePoints(tasks, STATUSES)).toBe(5)
  })

  test('leaves out the tasks that are not done', () => {
    const tasks = [DONE_TASK, { ...CONTACT_TASK, points: 8 }]

    expect(getDonePoints(tasks, STATUSES)).toBe(3)
  })

  test('takes a task without points as zero', () => {
    expect(getDonePoints([{ ...DONE_TASK, points: null }], STATUSES)).toBe(0)
  })

  test('leaves the subtasks out', () => {
    const subtask = { ...SUBTASK, statusId: DONE_STATUS.id, points: 5 }

    expect(getDonePoints([DONE_TASK, subtask], STATUSES)).toBe(3)
  })
})
