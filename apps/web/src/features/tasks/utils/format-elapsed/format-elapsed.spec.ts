import { describe, expect, test } from 'vitest'
import { formatElapsed } from './format-elapsed'

const SECOND = 1000
const MINUTE = 60 * SECOND
const HOUR = 60 * MINUTE

describe('formatElapsed', () => {
  test.each([
    [0, '0:00'],
    [5 * SECOND, '0:05'],
    [59 * SECOND + 999, '0:59'],
    [MINUTE, '1:00'],
    [12 * MINUTE + 34 * SECOND, '12:34'],
    [59 * MINUTE + 59 * SECOND, '59:59'],
    [HOUR, '1:00:00'],
    [HOUR + 2 * MINUTE + 3 * SECOND, '1:02:03'],
    [30 * HOUR + 5 * MINUTE, '30:05:00'],
  ])('writes %i milliseconds as %s', (milliseconds, text) => {
    expect(formatElapsed(milliseconds)).toBe(text)
  })

  test('writes a negative time, a clock that is behind, as zero', () => {
    expect(formatElapsed(-5 * SECOND)).toBe('0:00')
  })
})
