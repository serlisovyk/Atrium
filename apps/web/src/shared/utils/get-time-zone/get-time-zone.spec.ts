import { describe, expect, test } from 'vitest'
import { getTimeZone } from './get-time-zone'

describe('getTimeZone', () => {
  test('is the IANA zone of the browser', () => {
    expect(getTimeZone()).toBe(Intl.DateTimeFormat().resolvedOptions().timeZone)
    expect(getTimeZone()).not.toBe('')
  })
})
