import { describe, expect, test } from 'vitest'
import { RANK_PATTERN } from '@/ranks/constants'
import { rankBetween } from '../rank-between'
import { initialRanks } from './initial-ranks'

describe('initialRanks', () => {
  test('gives no ranks for zero items', () => {
    expect(initialRanks(0)).toEqual([])
  })

  test('gives a single short rank for one item', () => {
    const ranks = initialRanks(1)

    expect(ranks).toHaveLength(1)
    expect(ranks[0]).toMatch(RANK_PATTERN)
    expect(ranks[0]?.length).toBe(1)
  })

  test.each([2, 3, 10, 61, 62, 63, 100, 1000, 5000])(
    'gives %i valid ranks in strict ascending order',
    (count) => {
      const ranks = initialRanks(count)

      expect(ranks).toHaveLength(count)
      ranks.forEach((rank) => expect(rank).toMatch(RANK_PATTERN))
      ranks.slice(1).forEach((rank, index) => {
        expect((ranks[index] ?? '') < rank).toBe(true)
      })
    },
  )

  test('sorts as plain strings', () => {
    const ranks = initialRanks(500)

    expect([...ranks].sort()).toEqual(ranks)
  })

  test('keeps the ranks as short as the count allows', () => {
    expect(Math.max(...initialRanks(61).map((rank) => rank.length))).toBe(1)
    expect(Math.max(...initialRanks(1000).map((rank) => rank.length))).toBe(2)
  })

  test('leaves room to insert between neighbours with one more character', () => {
    const ranks = initialRanks(100)

    ranks.slice(1).forEach((rank, index) => {
      const before = ranks[index] ?? ''
      const inserted = rankBetween(before, rank)

      expect(inserted > before && inserted < rank).toBe(true)
      expect(inserted.length).toBeLessThanOrEqual(
        Math.max(before.length, rank.length) + 1,
      )
    })
  })

  test('is the same for the same count', () => {
    expect(initialRanks(7)).toEqual(initialRanks(7))
  })

  test.each([
    ['negative', -1],
    ['fractional', 1.5],
    ['not a number', Number.NaN],
    ['infinite', Number.POSITIVE_INFINITY],
  ])('throws for a count that is %s', (_label, count) => {
    expect(() => initialRanks(count)).toThrow()
  })
})
