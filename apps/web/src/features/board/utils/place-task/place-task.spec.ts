import { describe, expect, test } from 'vitest'
import {
  CONTACT_TASK,
  DONE_STATUS,
  FOOTER_TASK,
  MENU_TASK,
  SUBTASK,
  TODO_STATUS,
} from '@features/tasks/testing'
import { placeTask } from './place-task'

const TASKS = [FOOTER_TASK, CONTACT_TASK, SUBTASK, MENU_TASK]

function idsOf(tasks: readonly { id: string }[]) {
  return tasks.map(({ id }) => id)
}

describe('placeTask', () => {
  test('puts a task right after the card above it', () => {
    const placed = placeTask(TASKS, {
      taskId: FOOTER_TASK.id,
      statusId: TODO_STATUS.id,
      beforeId: CONTACT_TASK.id,
      afterId: SUBTASK.id,
    })

    expect(idsOf(placed)).toEqual(
      idsOf([CONTACT_TASK, FOOTER_TASK, SUBTASK, MENU_TASK]),
    )
  })

  test('puts a task before the card below it when there is none above', () => {
    const placed = placeTask(TASKS, {
      taskId: SUBTASK.id,
      statusId: TODO_STATUS.id,
      beforeId: null,
      afterId: FOOTER_TASK.id,
    })

    expect(idsOf(placed)).toEqual(
      idsOf([SUBTASK, FOOTER_TASK, CONTACT_TASK, MENU_TASK]),
    )
  })

  test('puts a task last when it has no neighbours', () => {
    const placed = placeTask(TASKS, {
      taskId: FOOTER_TASK.id,
      statusId: DONE_STATUS.id,
      beforeId: null,
      afterId: null,
    })

    expect(idsOf(placed)).toEqual(
      idsOf([CONTACT_TASK, SUBTASK, MENU_TASK, FOOTER_TASK]),
    )
  })

  test('gives the task the status of its new column', () => {
    const placed = placeTask(TASKS, {
      taskId: FOOTER_TASK.id,
      statusId: DONE_STATUS.id,
      beforeId: null,
      afterId: null,
    })

    expect(placed.find(({ id }) => id === FOOTER_TASK.id)?.statusId).toBe(
      DONE_STATUS.id,
    )
    expect(placed.find(({ id }) => id === CONTACT_TASK.id)?.statusId).toBe(
      TODO_STATUS.id,
    )
  })

  test('leaves the list as it is for an unknown task', () => {
    const placed = placeTask(TASKS, {
      taskId: 'c0000000-0000-4000-8000-000000000001',
      statusId: DONE_STATUS.id,
      beforeId: null,
      afterId: null,
    })

    expect(placed).toEqual(TASKS)
  })

  test('does not change the list it was given', () => {
    placeTask(TASKS, {
      taskId: FOOTER_TASK.id,
      statusId: DONE_STATUS.id,
      beforeId: null,
      afterId: null,
    })

    expect(idsOf(TASKS)).toEqual(
      idsOf([FOOTER_TASK, CONTACT_TASK, SUBTASK, MENU_TASK]),
    )
  })
})
