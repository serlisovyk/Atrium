import { describe, expect, test } from 'vitest'
import { parseIsoDate } from './parse-iso-date'

describe('parseIsoDate', () => {
  test('reads a calendar date as midnight UTC', () => {
    expect(parseIsoDate('2026-12-14')?.toISOString()).toBe(
      '2026-12-14T00:00:00.000Z',
    )
  })

  test('accepts the last day of a leap February', () => {
    expect(parseIsoDate('2028-02-29')?.toISOString()).toBe(
      '2028-02-29T00:00:00.000Z',
    )
  })

  test.each([
    '',
    '2026-02-29',
    '2026-13-01',
    '2026-00-10',
    '2026-1-1',
    '14.12.2026',
  ])('rejects %j', (value) => {
    expect(parseIsoDate(value)).toBeUndefined()
  })
})
