import { describe, expect, test } from 'vitest'
import {
  hasRequiredStatuses,
  isOpenCategory,
} from '@modules/statuses/statuses.utils'

describe('isOpenCategory', () => {
  test.each([
    ['backlog', true],
    ['unstarted', true],
    ['started', true],
    ['done', false],
    ['canceled', false],
  ] as const)('is %s open: %s', (category, expected) => {
    expect(isOpenCategory(category)).toBe(expected)
  })
})

describe('hasRequiredStatuses', () => {
  test.each([
    ['an open and a done status are left', 1, 1, null, true],
    ['nothing is left', 0, 0, null, false],
    ['only open statuses are left', 2, 0, null, false],
    ['only done statuses are left', 0, 2, null, false],
    ['a done replacement joins the open ones', 1, 0, 'done', true],
    ['an open replacement joins the done ones', 0, 1, 'started', true],
    ['a canceled replacement counts for neither', 1, 0, 'canceled', false],
    ['an open replacement does not make a done status', 1, 0, 'backlog', false],
    ['a done replacement does not make an open status', 0, 1, 'done', false],
  ] as const)('%s', (_label, openCount, doneCount, replacement, expected) => {
    expect(hasRequiredStatuses({ openCount, doneCount, replacement })).toBe(expected)
  })
})
