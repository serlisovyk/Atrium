import { describe, expect } from 'vitest'
import { fc, test } from '@fast-check/vitest'
import { RANK_PATTERN } from '@/ranks/constants'
import {
  MAX_SERIES_RANK_LENGTH,
  SERIES_LENGTH,
  SERIES_RUNS,
} from '@/ranks/testing/rank-testing.constants'
import {
  rankArbitrary,
  rankPairArbitrary,
  slotArbitrary,
} from '@/ranks/testing/rank.arbitraries'
import { rankBetween } from './rank-between'

function insertAtSlots(slots: number[]): string[] {
  const ranks: string[] = []

  slots.forEach((slot) => {
    const index = Math.floor(slot * (ranks.length + 1))
    const rank = rankBetween(ranks[index - 1] ?? null, ranks[index] ?? null)

    ranks.splice(index, 0, rank)
  })

  return ranks
}

describe('rankBetween properties', () => {
  test.prop([rankPairArbitrary])(
    'gives a valid rank strictly between two ranks',
    ([lower, upper]) => {
      const rank = rankBetween(lower, upper)

      expect(rank).toMatch(RANK_PATTERN)
      expect(rank > lower && rank < upper).toBe(true)
    },
  )

  test.prop([rankArbitrary])(
    'gives a valid rank strictly below the upper bound',
    (upper) => {
      const rank = rankBetween(null, upper)

      expect(rank).toMatch(RANK_PATTERN)
      expect(rank < upper).toBe(true)
    },
  )

  test.prop([rankArbitrary])(
    'gives a valid rank strictly above the lower bound',
    (lower) => {
      const rank = rankBetween(lower, null)

      expect(rank).toMatch(RANK_PATTERN)
      expect(rank > lower).toBe(true)
    },
  )

  test.prop(
    [
      fc.array(slotArbitrary, {
        minLength: SERIES_LENGTH,
        maxLength: SERIES_LENGTH,
      }),
    ],
    { numRuns: SERIES_RUNS },
  )(
    'keeps the order, the uniqueness and the length of ranks over a series of inserts',
    (slots) => {
      const ranks = insertAtSlots(slots)

      expect(ranks).toHaveLength(SERIES_LENGTH)
      expect(ranks.every((rank) => RANK_PATTERN.test(rank))).toBe(true)
      expect(ranks.every((rank) => rank.length <= MAX_SERIES_RANK_LENGTH)).toBe(true)
      expect(ranks.every((rank, index) => (ranks[index - 1] ?? '') < rank)).toBe(
        true,
      )
    },
  )
})
