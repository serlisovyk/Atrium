import { describe, expect, test } from 'vitest'
import { formatDateTime } from './format-date-time'

const ISO_DATE = '2026-12-06T12:00:00.000Z'

describe('formatDateTime', () => {
  test('writes the date and the time in the language', () => {
    expect(formatDateTime(ISO_DATE, 'en')).toMatch(/^Dec \d, 2026.*\d{1,2}:\d{2}/)
    expect(formatDateTime(ISO_DATE, 'uk')).toMatch(
      /^\d груд\. 2026 р\..*\d{2}:\d{2}$/,
    )
  })
})
