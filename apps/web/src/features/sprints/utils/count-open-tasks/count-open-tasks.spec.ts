import { describe, expect, test } from 'vitest'
import {
  CONTACT_TASK,
  DONE_STATUS,
  IDEA_TASK,
  MENU_TASK,
  STATUSES,
  SUBTASK,
} from '@features/tasks/testing'
import { countOpenTasks } from './count-open-tasks'

const DONE = { ...CONTACT_TASK, statusId: DONE_STATUS.id }

describe('countOpenTasks', () => {
  test('counts the tasks whose status is backlog, unstarted or started', () => {
    expect(countOpenTasks([IDEA_TASK, CONTACT_TASK, MENU_TASK], STATUSES)).toBe(3)
  })

  test('leaves out the done and canceled tasks', () => {
    expect(countOpenTasks([DONE, MENU_TASK], STATUSES)).toBe(1)
  })

  test('counts a subtask like any other task', () => {
    expect(countOpenTasks([MENU_TASK, SUBTASK], STATUSES)).toBe(2)
  })

  test('is zero for no tasks', () => {
    expect(countOpenTasks([], STATUSES)).toBe(0)
  })
})
