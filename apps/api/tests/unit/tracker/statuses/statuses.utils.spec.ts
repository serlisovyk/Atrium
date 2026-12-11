import { describe, expect, test } from 'vitest'
import {
  hasRequiredStatuses,
  isOpenCategory,
  planMove,
} from '@modules/tracker/statuses/statuses.utils'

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

describe('planMove', () => {
  const SIBLINGS = [
    { id: 'a', rank: 'F' },
    { id: 'b', rank: 'V' },
    { id: 'c', rank: 'k' },
  ]

  test('puts a status first, before the first rank', () => {
    const plan = planMove(SIBLINGS, 'c', null)

    expect(plan?.renumbered).toEqual([])
    expect(plan?.rank).toSatisfy((rank: string) => rank < 'F')
  })

  test('puts a status last, after the last rank', () => {
    const plan = planMove(SIBLINGS, 'a', 'c')

    expect(plan?.renumbered).toEqual([])
    expect(plan?.rank).toSatisfy((rank: string) => rank > 'k')
  })

  test('puts a status between the two neighbours', () => {
    const plan = planMove(SIBLINGS, 'c', 'a')

    expect(plan?.renumbered).toEqual([])
    expect(plan?.rank).toSatisfy((rank: string) => rank > 'F' && rank < 'V')
  })

  test('ignores the moved status when it looks for the neighbours', () => {
    const plan = planMove(SIBLINGS, 'b', 'a')

    expect(plan?.rank).toSatisfy((rank: string) => rank > 'F' && rank < 'k')
  })

  test('moves the only status', () => {
    expect(planMove([{ id: 'a', rank: 'V' }], 'a', null)?.renumbered).toEqual([])
  })

  test.each([
    ['the moved status itself', 'a'],
    ['a status that is not a sibling', 'z'],
  ])('refuses %s as the status to go after', (_label, afterId) => {
    expect(planMove(SIBLINGS, 'a', afterId)).toBeNull()
  })

  test('renumbers the others when the neighbours share a rank', () => {
    const siblings = [
      { id: 'a', rank: 'V' },
      { id: 'b', rank: 'V' },
      { id: 'c', rank: 'V' },
    ]

    const plan = planMove(siblings, 'c', 'a')

    const renumbered = plan?.renumbered ?? []

    expect(renumbered.map(({ id }) => id)).toEqual(['a', 'b'])
    expect(renumbered[0]?.rank).toSatisfy(
      (rank: string) => rank < (renumbered[1]?.rank ?? ''),
    )
    expect(plan?.rank).toSatisfy(
      (rank: string) =>
        rank > (renumbered[0]?.rank ?? '') && rank < (renumbered[1]?.rank ?? ''),
    )
  })
})
