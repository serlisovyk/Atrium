import { describe, expect, test } from 'vitest'
import { CONTACT_TASK, FOOTER_TASK } from '@features/tasks/testing'
import { patchTaskSaved } from './patch-task-saved'

const LIST = {
  tasks: [
    { ...FOOTER_TASK, isSaved: false, isWatching: false, watcherCount: 0 },
    { ...CONTACT_TASK, isSaved: false, isWatching: false, watcherCount: 0 },
  ],
  total: 2,
}

describe('patchTaskSaved', () => {
  test('sets the flag of the one task and keeps the others', () => {
    const [footer, contact] = patchTaskSaved(LIST, FOOTER_TASK.id, true)?.tasks ?? []

    expect(footer?.isSaved).toBe(true)
    expect(contact).toBe(LIST.tasks[1])
  })

  test('has nothing to patch without a cached list', () => {
    expect(patchTaskSaved(undefined, FOOTER_TASK.id, true)).toBeUndefined()
  })
})
