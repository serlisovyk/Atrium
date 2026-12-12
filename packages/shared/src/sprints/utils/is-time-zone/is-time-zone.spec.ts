import { describe, expect, test } from 'vitest'
import { isTimeZone } from './is-time-zone'

describe('isTimeZone', () => {
  test.each(['UTC', 'Europe/Kyiv'])('accepts %j', (value) => {
    expect(isTimeZone(value)).toBe(true)
  })

  test.each(['Mars/Base', '', 'UTC+2', '+02:00', '-0530', '+02'])(
    'rejects %j',
    (value) => {
      expect(isTimeZone(value)).toBe(false)
    },
  )
})
