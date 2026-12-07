import { RANK_ALPHABET, RANK_BASE, RANK_PATTERN } from '@/ranks/constants'

const FIRST_DIGIT = 0
const LAST_DIGIT = RANK_BASE - 1

function digitAt(rank: string, index: number): number {
  return index < rank.length
    ? RANK_ALPHABET.indexOf(rank.charAt(index))
    : FIRST_DIGIT
}

function characterOf(digit: number): string {
  return RANK_ALPHABET.charAt(digit)
}

function midpoint(lower: string, upper: string | null): string {
  if (upper !== null) {
    let prefixLength = 0

    while (digitAt(lower, prefixLength) === digitAt(upper, prefixLength)) {
      prefixLength++
    }

    if (prefixLength > 0) {
      return (
        upper.slice(0, prefixLength) +
        midpoint(lower.slice(prefixLength), upper.slice(prefixLength))
      )
    }
  }

  const lowerDigit = digitAt(lower, 0)
  const upperDigit = upper === null ? RANK_BASE : digitAt(upper, 0)

  if (upperDigit - lowerDigit > 1) {
    return characterOf(Math.round((lowerDigit + upperDigit) / 2))
  }

  if (upper !== null && upper.length > 1) {
    return upper.charAt(0)
  }

  return characterOf(lowerDigit) + midpoint(lower.slice(1), null)
}

function rankAfter(rank: string): string {
  const digit = digitAt(rank, 0)

  if (digit < LAST_DIGIT) {
    return characterOf(digit + 1)
  }

  return characterOf(LAST_DIGIT) + rankAfter(rank.slice(1))
}

function rankBefore(rank: string): string {
  const digit = digitAt(rank, 0)

  if (digit > FIRST_DIGIT + 1) {
    return characterOf(digit - 1)
  }

  if (digit === FIRST_DIGIT) {
    return characterOf(FIRST_DIGIT) + rankBefore(rank.slice(1))
  }

  return midpoint('', rank)
}

function assertRank(rank: string): void {
  if (!RANK_PATTERN.test(rank)) {
    throw new Error(`Invalid rank: "${rank}"`)
  }
}

export function rankBetween(before: string | null, after: string | null): string {
  if (before !== null) {
    assertRank(before)
  }

  if (after !== null) {
    assertRank(after)
  }

  if (before !== null && after !== null && before >= after) {
    throw new Error(`The rank "${before}" must be less than "${after}"`)
  }

  if (before === null && after !== null) {
    return rankBefore(after)
  }

  if (before !== null && after === null) {
    return rankAfter(before)
  }

  return midpoint(before ?? '', after)
}
