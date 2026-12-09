import { describe, expect, test } from 'vitest'
import {
  CONTACT_TASK,
  DONE_STATUS,
  FOOTER_TASK,
  SUBTASK,
  TODO_STATUS,
} from '@features/tasks/testing'
import { isSamePlace } from './is-same-place'

const TASKS = [FOOTER_TASK, CONTACT_TASK, SUBTASK]

describe('isSamePlace', () => {
  test('is true for the neighbours the card already has', () => {
    expect(
      isSamePlace(TASKS, {
        taskId: CONTACT_TASK.id,
        statusId: TODO_STATUS.id,
        beforeId: FOOTER_TASK.id,
        afterId: SUBTASK.id,
      }),
    ).toBe(true)
  })

  test('is false for other neighbours', () => {
    expect(
      isSamePlace(TASKS, {
        taskId: CONTACT_TASK.id,
        statusId: TODO_STATUS.id,
        beforeId: SUBTASK.id,
        afterId: null,
      }),
    ).toBe(false)
  })

  test('is false for another column', () => {
    expect(
      isSamePlace(TASKS, {
        taskId: CONTACT_TASK.id,
        statusId: DONE_STATUS.id,
        beforeId: null,
        afterId: null,
      }),
    ).toBe(false)
  })

  test('is false for a card that is not on the board', () => {
    expect(
      isSamePlace(TASKS, {
        taskId: 'c0000000-0000-4000-8000-000000000001',
        statusId: TODO_STATUS.id,
        beforeId: null,
        afterId: null,
      }),
    ).toBe(false)
  })
})
