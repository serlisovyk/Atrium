import { describe, expect, test } from 'vitest'
import { toTimeEntryRequest } from './to-time-entry-request'

describe('toTimeEntryRequest', () => {
  test('turns the typed duration into minutes and keeps the day and the note', () => {
    expect(
      toTimeEntryRequest({
        duration: '1г 30хв',
        date: '2026-12-10',
        note: 'Review',
      }),
    ).toEqual({ date: '2026-12-10', minutes: 90, note: 'Review' })
  })

  test('refuses a duration the form did not validate', () => {
    expect(() =>
      toTimeEntryRequest({ duration: 'abc', date: '2026-12-10', note: '' }),
    ).toThrow()
  })

  test('rounds decimal hours to the nearest minute', () => {
    expect(
      toTimeEntryRequest({ duration: '1.5h', date: '2026-12-10', note: '' }).minutes,
    ).toBe(90)
  })
})
