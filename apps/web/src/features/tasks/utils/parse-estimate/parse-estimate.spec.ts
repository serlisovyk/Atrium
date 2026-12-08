import { describe, expect, test } from 'vitest'
import { parseEstimate } from './parse-estimate'

describe('parseEstimate', () => {
  test.each([
    ['1h 30m', 90],
    ['1г 30хв', 90],
    ['2h', 120],
    ['2г', 120],
    ['45m', 45],
    ['45хв', 45],
    ['1h30m', 90],
    ['  1H   30M  ', 90],
    ['1Г 30ХВ', 90],
    ['90m', 90],
    ['1h 90m', 150],
    ['40h', 2400],
    ['15m', 15],
  ])('reads %s as %i minutes', (input, minutes) => {
    expect(parseEstimate(input)).toEqual({ isValid: true, minutes })
  })

  test.each(['', '   '])('reads %j as no estimate', (input) => {
    expect(parseEstimate(input)).toEqual({ isValid: true, minutes: null })
  })

  test.each(['1h 10m', '10m', '1г 20хв', '7m'])(
    'refuses %s: the step is 15 minutes, nothing is rounded',
    (input) => {
      expect(parseEstimate(input)).toEqual({
        isValid: false,
        code: 'ESTIMATE_STEP',
      })
    },
  )

  test.each(['40h 15m', '41h', '2401m', `${'9'.repeat(400)}m`])(
    'refuses %s as too long',
    (input) => {
      expect(parseEstimate(input)).toEqual({ isValid: false, code: 'TOO_LONG' })
    },
  )

  test.each([
    '0m',
    '0h 0m',
    '90',
    'abc',
    '1 hour',
    'h',
    '1h,5',
    '1.5h',
    '-1h',
    '30m 1h',
    '1h 1h',
    '1h 30',
  ])('refuses %s as not an estimate', (input) => {
    expect(parseEstimate(input)).toEqual({ isValid: false, code: 'INVALID' })
  })
})
