import { describe, expect, test } from 'vitest'
import { CONTACT_TASK, FOOTER_TASK } from '@features/tasks/testing'
import { patchTaskWatch } from './patch-task-watch'

const WATCHED = { isSaved: false, isWatching: true, watcherCount: 2 }

const UNWATCHED = { isSaved: false, isWatching: false, watcherCount: 2 }

const LIST = {
  tasks: [
    { ...FOOTER_TASK, ...UNWATCHED },
    { ...CONTACT_TASK, ...UNWATCHED },
  ],
  total: 2,
}

describe('patchTaskWatch', () => {
  test('turns watching on and adds one to the count of that task only', () => {
    const [footer, contact] =
      patchTaskWatch(LIST, FOOTER_TASK.number, true)?.tasks ?? []

    expect(footer).toMatchObject({ isWatching: true, watcherCount: 3 })
    expect(contact).toBe(LIST.tasks[1])
  })

  test('turns watching off and takes one from the count', () => {
    const list = { ...LIST, tasks: [{ ...FOOTER_TASK, ...WATCHED }] }

    const [footer] = patchTaskWatch(list, FOOTER_TASK.number, false)?.tasks ?? []

    expect(footer).toMatchObject({ isWatching: false, watcherCount: 1 })
  })

  test('keeps the count when the task is already in that state', () => {
    const list = { ...LIST, tasks: [{ ...FOOTER_TASK, ...WATCHED }] }

    expect(patchTaskWatch(list, FOOTER_TASK.number, true)).toEqual(list)
  })

  test('never takes the count below zero', () => {
    const list = {
      ...LIST,
      tasks: [{ ...FOOTER_TASK, ...WATCHED, watcherCount: 0 }],
    }

    const [footer] = patchTaskWatch(list, FOOTER_TASK.number, false)?.tasks ?? []

    expect(footer?.watcherCount).toBe(0)
  })

  test('has nothing to patch without a cached list', () => {
    expect(patchTaskWatch(undefined, FOOTER_TASK.number, true)).toBeUndefined()
  })
})
