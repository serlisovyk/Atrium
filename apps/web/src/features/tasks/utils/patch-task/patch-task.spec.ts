import { describe, expect, test } from 'vitest'
import { CONTACT_TASK, FOOTER_TASK } from '../../testing'
import { patchTask } from './patch-task'

describe('patchTask', () => {
  test('applies the request to the task of that number only', () => {
    const tasks = [FOOTER_TASK, CONTACT_TASK]

    expect(patchTask(tasks, FOOTER_TASK.number, { priority: 'urgent' })).toEqual([
      { ...FOOTER_TASK, priority: 'urgent' },
      CONTACT_TASK,
    ])
  })

  test('sets a cleared field to null', () => {
    const [patched] = patchTask([FOOTER_TASK], FOOTER_TASK.number, {
      assigneeId: null,
    })

    expect(patched?.assigneeId).toBeNull()
  })

  test('does not change the given list', () => {
    const tasks = [FOOTER_TASK]

    patchTask(tasks, FOOTER_TASK.number, { title: 'Another' })

    expect(tasks).toEqual([FOOTER_TASK])
  })

  test('keeps the list when no task has that number', () => {
    expect(patchTask([FOOTER_TASK], 99, { title: 'Another' })).toEqual([FOOTER_TASK])
  })
})
