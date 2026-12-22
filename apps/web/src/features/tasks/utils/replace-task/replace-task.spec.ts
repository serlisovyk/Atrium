import { describe, expect, test } from 'vitest'
import { CONTACT_TASK, FOOTER_TASK } from '../../testing'
import { replaceTask } from './replace-task'

describe('replaceTask', () => {
  test('takes the newer task of the server in place of the cached one', () => {
    const next = {
      ...FOOTER_TASK,
      title: 'Theirs',
      updatedAt: '2099-01-01T00:00:00.000Z',
    }

    expect(replaceTask([FOOTER_TASK, CONTACT_TASK], next)).toEqual([
      next,
      CONTACT_TASK,
    ])
  })

  test('keeps a cached task that is newer than the given one', () => {
    const stale = {
      ...FOOTER_TASK,
      title: 'Stale',
      updatedAt: '2000-01-01T00:00:00.000Z',
    }

    expect(replaceTask([FOOTER_TASK], stale)).toEqual([FOOTER_TASK])
  })
})
