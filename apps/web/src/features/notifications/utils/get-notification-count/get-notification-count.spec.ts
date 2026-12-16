import { describe, expect, test } from 'vitest'
import { getNotificationCount } from './get-notification-count'

describe('getNotificationCount', () => {
  test('reads the number of events the server collapsed into the row', () => {
    expect(getNotificationCount({ count: 3 })).toBe(3)
  })

  test.each([
    ['missing', {}],
    ['zero', { count: 0 }],
    ['a fraction', { count: 2.5 }],
    ['text', { count: '3' }],
  ])('is one when the count is %s', (_name, data) => {
    expect(getNotificationCount(data)).toBe(1)
  })
})
