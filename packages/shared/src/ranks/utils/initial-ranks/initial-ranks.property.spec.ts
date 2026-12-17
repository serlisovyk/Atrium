import { describe, expect } from 'vitest'
import { fc, test } from '@fast-check/vitest'
import { RANK_PATTERN } from '@/ranks/constants'
import { MAX_INITIAL_RANKS } from '@/ranks/testing/rank-testing.constants'
import { initialRanks } from './initial-ranks'

describe('initialRanks properties', () => {
  test.prop([fc.integer({ min: 0, max: MAX_INITIAL_RANKS })])(
    'gives the requested number of valid, unique, strictly ascending ranks',
    (count) => {
      const ranks = initialRanks(count)

      expect(ranks).toHaveLength(count)
      expect(ranks.every((rank) => RANK_PATTERN.test(rank))).toBe(true)
      expect(ranks.every((rank, index) => (ranks[index - 1] ?? '') < rank)).toBe(
        true,
      )
    },
  )
})
