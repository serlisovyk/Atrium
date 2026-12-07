import { describe, expect, test } from 'vitest'
import { RANK_PATTERN } from '@/ranks/constants'
import { rankBetween } from './rank-between'

function expectStrictlyAscending(ranks: string[]): void {
  ranks.slice(1).forEach((rank, index) => {
    expect((ranks[index] ?? '') < rank).toBe(true)
  })
}

function expectValidRanks(ranks: string[]): void {
  ranks.forEach((rank) => expect(rank).toMatch(RANK_PATTERN))
}

describe('rankBetween', () => {
  test('gives a rank to an empty list', () => {
    expect(rankBetween(null, null)).toMatch(RANK_PATTERN)
  })

  test('gives a rank after the last one', () => {
    const rank = rankBetween('V', null)

    expect(rank > 'V').toBe(true)
    expect(rank).toMatch(RANK_PATTERN)
  })

  test('gives a rank before the first one', () => {
    const rank = rankBetween(null, 'V')

    expect(rank < 'V').toBe(true)
    expect(rank).toMatch(RANK_PATTERN)
  })

  test('gives a rank between two neighbours', () => {
    const rank = rankBetween('A', 'z')

    expect(rank > 'A' && rank < 'z').toBe(true)
  })

  test('adds a character between adjacent digits', () => {
    const rank = rankBetween('a', 'b')

    expect(rank > 'a' && rank < 'b').toBe(true)
    expect(rank).toMatch(RANK_PATTERN)
  })

  test('keeps the shared prefix of the neighbours', () => {
    const rank = rankBetween('Vc', 'Vx')

    expect(rank.startsWith('V')).toBe(true)
    expect(rank > 'Vc' && rank < 'Vx').toBe(true)
  })

  test('goes after the last digit of the alphabet', () => {
    const rank = rankBetween('z', null)

    expect(rank > 'z').toBe(true)
    expect(rank).toMatch(RANK_PATTERN)
  })

  test('goes before the smallest rank', () => {
    const rank = rankBetween(null, '1')

    expect(rank < '1').toBe(true)
    expect(rank).toMatch(RANK_PATTERN)
  })

  test('goes before a rank that starts with a zero', () => {
    const rank = rankBetween(null, '0V')

    expect(rank < '0V').toBe(true)
    expect(rank).toMatch(RANK_PATTERN)
  })

  test('is the same for the same neighbours', () => {
    expect(rankBetween('a', 'c')).toBe(rankBetween('a', 'c'))
  })

  test.each([
    ['equal neighbours', 'a', 'a'],
    ['neighbours in the wrong order', 'b', 'a'],
    ['a prefix after its extension', 'ab', 'a'],
  ])('throws for %s', (_label, before, after) => {
    expect(() => rankBetween(before, after)).toThrow()
  })

  test.each([
    ['an empty rank', ''],
    ['a trailing zero', 'a0'],
    ['a character outside the alphabet', 'a-'],
    ['a space', 'a b'],
  ])('throws for a neighbour with %s', (_label, rank) => {
    expect(() => rankBetween(rank, null)).toThrow()
    expect(() => rankBetween(null, rank)).toThrow()
  })

  describe('a thousand inserts', () => {
    const INSERTS = 1000

    test('at the start stay ordered and short', () => {
      const ranks: string[] = []

      for (let index = 0; index < INSERTS; index++) {
        ranks.unshift(rankBetween(null, ranks[0] ?? null))
      }

      expectValidRanks(ranks)
      expectStrictlyAscending(ranks)
      expect(Math.max(...ranks.map((rank) => rank.length))).toBeLessThanOrEqual(40)
    })

    test('at the end stay ordered and short', () => {
      const ranks: string[] = []

      for (let index = 0; index < INSERTS; index++) {
        ranks.push(rankBetween(ranks.at(-1) ?? null, null))
      }

      expectValidRanks(ranks)
      expectStrictlyAscending(ranks)
      expect(Math.max(...ranks.map((rank) => rank.length))).toBeLessThanOrEqual(30)
    })

    test('between the same two neighbours stay ordered', () => {
      const first = 'A'
      const last = 'B'
      const ranks = [first, last]

      for (let index = 0; index < INSERTS; index++) {
        ranks.splice(1, 0, rankBetween(first, ranks[1] ?? null))
      }

      expectValidRanks(ranks)
      expectStrictlyAscending(ranks)
      expect(Math.max(...ranks.map((rank) => rank.length))).toBeLessThanOrEqual(200)
    })

    test('between the same two neighbours, on the other side, stay ordered', () => {
      const first = 'A'
      const last = 'B'
      const ranks = [first, last]

      for (let index = 0; index < INSERTS; index++) {
        ranks.splice(ranks.length - 1, 0, rankBetween(ranks.at(-2) ?? null, last))
      }

      expectValidRanks(ranks)
      expectStrictlyAscending(ranks)
    })

    test('at random places stay ordered and short', () => {
      let seed = 1
      const random = (): number => {
        seed = (seed * 16807) % 2147483647
        return seed / 2147483647
      }
      const ranks: string[] = []

      for (let index = 0; index < INSERTS; index++) {
        const position = Math.floor(random() * (ranks.length + 1))
        ranks.splice(
          position,
          0,
          rankBetween(ranks[position - 1] ?? null, ranks[position] ?? null),
        )
      }

      expectValidRanks(ranks)
      expectStrictlyAscending(ranks)
      expect(Math.max(...ranks.map((rank) => rank.length))).toBeLessThanOrEqual(20)
    })
  })
})
