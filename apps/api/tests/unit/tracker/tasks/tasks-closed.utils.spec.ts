import { describe, expect, test } from 'vitest'
import {
  isClosedCategory,
  toClosedAt,
} from '@modules/tracker/tasks/tasks-closed.utils'

const NOW = new Date('2026-12-10T12:00:00.000Z')

const EARLIER = new Date('2026-12-09T09:00:00.000Z')

describe('isClosedCategory', () => {
  test.each([
    ['backlog', false],
    ['unstarted', false],
    ['started', false],
    ['done', true],
    ['canceled', true],
  ] as const)('is %s closed: %s', (category, expected) => {
    expect(isClosedCategory(category)).toBe(expected)
  })
})

describe('toClosedAt', () => {
  test.each(['done', 'canceled'] as const)(
    'sets the time when a task goes into %s',
    (category) => {
      expect(toClosedAt(category, null, NOW)).toEqual(NOW)
    },
  )

  test.each(['done', 'canceled'] as const)(
    'keeps the time of a closed task that stays closed in %s',
    (category) => {
      expect(toClosedAt(category, EARLIER, NOW)).toEqual(EARLIER)
    },
  )

  test.each(['backlog', 'unstarted', 'started'] as const)(
    'clears the time when a closed task goes back to %s',
    (category) => {
      expect(toClosedAt(category, EARLIER, NOW)).toBeNull()
    },
  )

  test('leaves an open task open', () => {
    expect(toClosedAt('started', null, NOW)).toBeNull()
  })
})
