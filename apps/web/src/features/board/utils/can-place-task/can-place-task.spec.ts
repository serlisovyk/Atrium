import { describe, expect, test } from 'vitest'
import {
  CONTACT_TASK,
  FOOTER_TASK,
  MENU_TASK,
  TODO_STATUS,
} from '@features/tasks/testing'
import { canPlaceTask } from './can-place-task'

const TASKS = [FOOTER_TASK, CONTACT_TASK]

const PLACEMENT = {
  taskId: FOOTER_TASK.id,
  statusId: TODO_STATUS.id,
  beforeId: CONTACT_TASK.id,
  afterId: null,
}

describe('canPlaceTask', () => {
  test('is true when the board holds the task and its neighbours', () => {
    expect(canPlaceTask(TASKS, PLACEMENT)).toBe(true)
  })

  test('is true for a column with no neighbours', () => {
    const placement = { ...PLACEMENT, beforeId: null }

    expect(canPlaceTask(TASKS, placement)).toBe(true)
  })

  test('is false when the board lacks the task', () => {
    expect(canPlaceTask([CONTACT_TASK], PLACEMENT)).toBe(false)
  })

  test('is false when the board lacks the card above', () => {
    expect(canPlaceTask([FOOTER_TASK], PLACEMENT)).toBe(false)
  })

  test('is false when the board lacks the card below', () => {
    const placement = { ...PLACEMENT, beforeId: null, afterId: MENU_TASK.id }

    expect(canPlaceTask(TASKS, placement)).toBe(false)
  })
})
