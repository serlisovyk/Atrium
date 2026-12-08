import { describe, expect, test } from 'vitest'
import { formatEstimate } from './format-estimate'

const UK_UNITS = { hours: 'г', minutes: 'хв' }
const EN_UNITS = { hours: 'h', minutes: 'm' }

describe('formatEstimate', () => {
  test.each([
    [90, '1г 30хв'],
    [120, '2г'],
    [45, '45хв'],
    [2400, '40г'],
    [0, '0хв'],
  ])('writes %i minutes as %s in Ukrainian', (minutes, text) => {
    expect(formatEstimate(minutes, UK_UNITS)).toBe(text)
  })

  test('writes the units of the language it is given', () => {
    expect(formatEstimate(90, EN_UNITS)).toBe('1h 30m')
  })
})
