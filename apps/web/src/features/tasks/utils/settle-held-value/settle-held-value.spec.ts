import { describe, expect, test } from 'vitest'
import { toHeldValue } from '../to-held-value'
import { settleHeldValue } from './settle-held-value'

const SEEN_AT = '2020-01-01T00:00:00.000Z'

const SAVED_AT = '2020-01-02T00:00:00.000Z'

const SENT = { ...toHeldValue('Old', SEEN_AT), current: 'Mine', sent: 'Mine' }

describe('settleHeldValue', () => {
  test('lets go of a saved value', () => {
    expect(settleHeldValue(SENT, 'Mine', { isSaved: true })).toBeNull()
  })

  test('counts what was typed meanwhile from the saved value', () => {
    const typed = { ...SENT, current: 'Mine and more' }

    expect(
      settleHeldValue(typed, 'Mine', { isSaved: true, updatedAt: SAVED_AT }),
    ).toEqual({ ...typed, original: 'Mine', updatedAt: SAVED_AT, sent: null })
  })

  test('drops a failed value that was not typed over', () => {
    expect(settleHeldValue(SENT, 'Mine', { isSaved: false })).toBeNull()
  })

  test('keeps what was typed during a failed save', () => {
    const typed = { ...SENT, current: 'Mine and more' }

    expect(settleHeldValue(typed, 'Mine', { isSaved: false })).toEqual({
      ...typed,
      sent: null,
    })
  })

  test('leaves a value that waits for a later save', () => {
    expect(settleHeldValue(SENT, 'Earlier', { isSaved: true })).toBe(SENT)
  })
})
