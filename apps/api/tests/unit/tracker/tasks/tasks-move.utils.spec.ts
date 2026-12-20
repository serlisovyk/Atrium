import { describe, expect, test } from 'vitest'
import { planTaskMove } from '@modules/tracker/tasks/tasks-move.utils'
import { TASK_RANK_MAX_LENGTH } from '@modules/tracker/tasks/tasks.constants'

describe('planTaskMove', () => {
  const COLUMN = [
    { id: 'a', rank: 'F' },
    { id: 'b', rank: 'V' },
    { id: 'c', rank: 'k' },
  ]

  test('puts a card between its two neighbours', () => {
    const plan = planTaskMove(COLUMN, 'x', 'a', 'b')

    expect(plan?.renumbered).toEqual([])
    expect(plan?.rank).toSatisfy((rank: string) => rank > 'F' && rank < 'V')
  })

  test('puts a card first when only the card below is named', () => {
    const plan = planTaskMove(COLUMN, 'x', null, 'a')

    expect(plan?.rank).toSatisfy((rank: string) => rank < 'F')
  })

  test('puts a card last when neither neighbour is named', () => {
    const plan = planTaskMove(COLUMN, 'x', null, null)

    expect(plan?.rank).toSatisfy((rank: string) => rank > 'k')
  })

  test('puts a card right after the card above when nothing is named below', () => {
    const plan = planTaskMove(COLUMN, 'x', 'a', null)

    expect(plan?.rank).toSatisfy((rank: string) => rank > 'F' && rank < 'V')
  })

  test('puts a card right before the card below when nothing is named above', () => {
    const plan = planTaskMove(COLUMN, 'x', null, 'c')

    expect(plan?.rank).toSatisfy((rank: string) => rank > 'V' && rank < 'k')
  })

  test('puts a card in an empty column', () => {
    const plan = planTaskMove([], 'x', null, null)

    expect(plan).toEqual({ rank: expect.any(String), renumbered: [] })
  })

  test('puts a card right after the card above when the one below is farther', () => {
    const plan = planTaskMove(COLUMN, 'x', 'a', 'c')

    expect(plan?.rank).toSatisfy((rank: string) => rank > 'F' && rank < 'V')
  })

  test('ignores the moved card when it looks for the neighbours', () => {
    const plan = planTaskMove(COLUMN, 'b', 'a', 'c')

    expect(plan?.rank).toSatisfy((rank: string) => rank > 'F' && rank < 'k')
  })

  test('moves the only card of a column', () => {
    expect(planTaskMove([{ id: 'a', rank: 'V' }], 'a', null, null)).not.toBeNull()
  })

  test.each([
    ['a card that is not in the column above', 'x', 'nope', null],
    ['an unknown card below', 'x', null, 'nope'],
    ['the moved card above', 'a', 'a', null],
    ['the moved card below', 'a', null, 'a'],
    ['the cards in the wrong order', 'x', 'b', 'a'],
    ['the same card above and below', 'x', 'a', 'a'],
  ])('refuses %s', (_label, id, beforeId, afterId) => {
    expect(planTaskMove(COLUMN, id, beforeId, afterId)).toBeNull()
  })

  test('renumbers the column when the two neighbours share a rank', () => {
    const tied = [
      { id: 'a', rank: 'V' },
      { id: 'b', rank: 'V' },
      { id: 'c', rank: 'k' },
    ]

    const plan = planTaskMove(tied, 'x', 'a', 'b')

    const ranks = plan?.renumbered.map(({ rank }) => rank) ?? []

    expect(plan?.renumbered.map(({ id }) => id)).toEqual(['a', 'b', 'c'])
    expect(ranks).toEqual(ranks.toSorted())
    expect(new Set(ranks).size).toBe(3)
    expect(plan?.rank).toSatisfy(
      (rank: string) => rank > (ranks[0] ?? '') && rank < (ranks[1] ?? ''),
    )
  })

  test('renumbers the column when the new rank would be too long', () => {
    const long = 'V'.repeat(TASK_RANK_MAX_LENGTH)

    const crowded = [
      { id: 'a', rank: long },
      { id: 'b', rank: `${long}1` },
    ]

    const plan = planTaskMove(crowded, 'x', 'a', 'b')

    expect(plan?.renumbered).toHaveLength(2)
    expect(plan?.rank.length).toBeLessThanOrEqual(TASK_RANK_MAX_LENGTH)
  })
})
