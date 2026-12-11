import { describe, expect, test } from 'vitest'
import { parseDuration } from './parse-duration'

describe('parseDuration', () => {
  test.each([
    ['1h 30m', 90],
    ['1h30m', 90],
    ['  1H   30M  ', 90],
    ['1г 30хв', 90],
    ['1 год 30 хв', 90],
    ['1 година 30 хвилин', 90],
    ['2 години', 120],
    ['90m', 90],
    ['90 min', 90],
    ['1 hour 5 minutes', 65],
    ['2h', 120],
    ['45хв', 45],
    ['1m', 1],
    ['1h 90m', 150],
    ['24h', 1440],
    ['1440m', 1440],
  ])('reads %s as %i minutes', (input, minutes) => {
    expect(parseDuration(input)).toEqual({ isValid: true, minutes })
  })

  test.each([
    ['1.5h', 90],
    ['1,5 год', 90],
    ['0.25h', 15],
    ['1.5h 15m', 105],
    ['1.33h', 80],
    ['0.01h', 1],
  ])('reads the decimal hours of %s as %i minutes', (input, minutes) => {
    expect(parseDuration(input)).toEqual({ isValid: true, minutes })
  })

  test.each(['', '   '])('reads %j as a missing value', (input) => {
    expect(parseDuration(input)).toEqual({ isValid: false, code: 'REQUIRED' })
  })

  test.each(['0m', '0h 0m', '0h', '0.001h'])('refuses %s as nothing', (input) => {
    expect(parseDuration(input)).toEqual({ isValid: false, code: 'INVALID' })
  })

  test.each(['24h 1m', '25h', '1441m', '1.5h 1400m', `${'9'.repeat(400)}m`])(
    'refuses %s as more than a day',
    (input) => {
      expect(parseDuration(input)).toEqual({ isValid: false, code: 'TOO_LONG' })
    },
  )

  test.each([
    '90',
    'abc',
    'h',
    'm',
    '1.5m',
    '1h,5',
    '-1h',
    '30m 1h',
    '1h 1h',
    '1h 30',
    '1 hour 30',
    '1h and 30m',
    '1h30',
    '1..5h',
    '.5h',
  ])('refuses %s as not a duration', (input) => {
    expect(parseDuration(input)).toEqual({ isValid: false, code: 'INVALID' })
  })
})
