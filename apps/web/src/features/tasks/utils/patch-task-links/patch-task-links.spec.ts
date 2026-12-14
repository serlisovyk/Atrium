import { describe, expect, test } from 'vitest'
import type { TaskLink, TaskLinks } from '@atrium/shared'
import { addTaskLink, removeTaskLink } from './patch-task-links'

const FIRST: TaskLink = {
  id: 'c0000000-0000-4000-8000-000000000001',
  key: 'WEB-3',
  title: 'Fix the menu',
  statusCategory: 'started',
}

const SECOND: TaskLink = {
  id: 'c0000000-0000-4000-8000-000000000002',
  key: 'WEB-2',
  title: 'Write the contact page',
  statusCategory: 'unstarted',
}

const LINKS: TaskLinks = {
  blocks: [FIRST],
  blockedBy: [],
  relates: [SECOND],
  duplicates: [],
  duplicatedBy: [],
}

describe('addTaskLink', () => {
  test('appends the item to its group and leaves the others', () => {
    expect(addTaskLink(LINKS, 'blocks', SECOND)).toEqual({
      ...LINKS,
      blocks: [FIRST, SECOND],
    })
  })

  test('does not change the links it was given', () => {
    addTaskLink(LINKS, 'blocks', SECOND)

    expect(LINKS.blocks).toEqual([FIRST])
  })
})

describe('removeTaskLink', () => {
  test('drops the item with the id from whatever group holds it', () => {
    expect(removeTaskLink(LINKS, SECOND.id)).toEqual({ ...LINKS, relates: [] })
  })

  test('returns every group when the id is unknown', () => {
    expect(removeTaskLink(LINKS, 'unknown')).toEqual(LINKS)
  })
})
