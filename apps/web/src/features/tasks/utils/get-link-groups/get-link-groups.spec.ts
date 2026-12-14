import { describe, expect, test } from 'vitest'
import type { TaskLink, TaskLinks } from '@atrium/shared'
import { getLinkGroups } from './get-link-groups'

const ITEM: TaskLink = {
  id: 'c0000000-0000-4000-8000-000000000001',
  key: 'WEB-3',
  title: 'Fix the menu',
  statusCategory: 'started',
}

const NO_LINKS: TaskLinks = {
  blocks: [],
  blockedBy: [],
  relates: [],
  duplicates: [],
  duplicatedBy: [],
}

describe('getLinkGroups', () => {
  test('keeps only the groups that have items, in the order of the section', () => {
    const links = { ...NO_LINKS, duplicates: [ITEM], blockedBy: [ITEM] }

    expect(getLinkGroups(links)).toEqual([
      { group: 'blockedBy', items: [ITEM] },
      { group: 'duplicates', items: [ITEM] },
    ])
  })

  test('gives nothing when there are no links', () => {
    expect(getLinkGroups(NO_LINKS)).toEqual([])
  })
})
