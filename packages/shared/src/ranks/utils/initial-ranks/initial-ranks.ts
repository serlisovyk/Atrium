import { RANK_ALPHABET, RANK_BASE } from '@/ranks/constants'

const TRAILING_ZEROS_PATTERN = /0+$/

function lengthFor(count: number): number {
  let length = 1

  while (RANK_BASE ** length <= count) {
    length++
  }

  return length
}

function encode(value: number, length: number): string {
  let rest = value
  let digits = ''

  for (let index = 0; index < length; index++) {
    digits = RANK_ALPHABET.charAt(rest % RANK_BASE) + digits
    rest = Math.floor(rest / RANK_BASE)
  }

  return digits.replace(TRAILING_ZEROS_PATTERN, '')
}

export function initialRanks(count: number): string[] {
  if (!Number.isSafeInteger(count) || count < 0) {
    throw new Error(`The count must be a non-negative integer, got ${count}`)
  }

  const length = lengthFor(count)
  const span = RANK_BASE ** length

  return Array.from({ length: count }, (_item, index) =>
    encode(Math.floor(((index + 1) * span) / (count + 1)), length),
  )
}
