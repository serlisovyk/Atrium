import { describe, expect, test } from 'vitest'
import { parseDailyPattern } from './parse-daily-pattern'

describe('parseDailyPattern', () => {
  test.each([
    ['0 3 * * *', '03:00'],
    ['30 14 * * *', '14:30'],
    ['5 0 * * *', '00:05'],
  ])('reads %s as %s', (pattern, time) => {
    expect(parseDailyPattern(pattern)).toBe(time)
  })

  test.each([
    '*/5 * * * *',
    '0 3 * * 1',
    '0 3 1 * *',
    '60 3 * * *',
    '0 24 * * *',
    'x',
  ])('leaves %s as it is', (pattern) => {
    expect(parseDailyPattern(pattern)).toBeUndefined()
  })
})
