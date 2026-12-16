import { describe, expect, test } from 'vitest'
import { notificationCountSchema } from './notifications.schemas'

describe('notificationCountSchema', () => {
  test('accepts a positive whole number of events', () => {
    expect(notificationCountSchema.parse({ count: 3 })).toEqual({ count: 3 })
  })

  test.each([[0], [-1], [2.5], ['3']])('rejects %j', (count) => {
    expect(notificationCountSchema.safeParse({ count }).success).toBe(false)
  })
})
