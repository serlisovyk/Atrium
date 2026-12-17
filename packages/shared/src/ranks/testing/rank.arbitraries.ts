import { fc } from '@fast-check/vitest'
import { RANK_ALPHABET, RANK_BASE, RANK_PATTERN } from '@/ranks/constants'
import {
  LAST_SLOT_FRACTION,
  MAX_ARBITRARY_RANK_LENGTH,
} from './rank-testing.constants'

export type RankPair = readonly [lower: string, upper: string]

export const rankArbitrary: fc.Arbitrary<string> = fc
  .string({
    unit: fc
      .integer({ min: 0, max: RANK_BASE - 1 })
      .map((digit) => RANK_ALPHABET.charAt(digit)),
    minLength: 1,
    maxLength: MAX_ARBITRARY_RANK_LENGTH,
  })
  .filter((rank) => RANK_PATTERN.test(rank))

export const rankPairArbitrary: fc.Arbitrary<RankPair> = fc
  .tuple(rankArbitrary, rankArbitrary)
  .filter(([first, second]) => first !== second)
  .map(([first, second]) => (first < second ? [first, second] : [second, first]))

export const slotArbitrary: fc.Arbitrary<number> = fc.oneof(
  fc.constant(0),
  fc.constant(LAST_SLOT_FRACTION),
  fc.double({ min: 0, max: 1, maxExcluded: true, noNaN: true }),
)
