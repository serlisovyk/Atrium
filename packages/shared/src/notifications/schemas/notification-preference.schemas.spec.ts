import { describe, expect, test } from 'vitest'
import { NOTIFICATION_TYPE } from '../constants'
import {
  notificationPreferencesResponseSchema,
  updateNotificationPreferencesRequestSchema,
} from './notification-preference.schemas'

const ALL_TYPES = Object.values(NOTIFICATION_TYPE)

describe('notificationPreferencesResponseSchema', () => {
  test('accepts a list of types with their flags', () => {
    const body = { items: [{ type: 'task_assigned', enabled: false }] }

    expect(notificationPreferencesResponseSchema.parse(body)).toEqual(body)
  })

  test('rejects an unknown type', () => {
    const body = { items: [{ type: 'weekly_digest', enabled: true }] }

    expect(notificationPreferencesResponseSchema.safeParse(body).success).toBe(false)
  })
})

describe('updateNotificationPreferencesRequestSchema', () => {
  test('accepts every type once', () => {
    const items = ALL_TYPES.map((type) => ({ type, enabled: true }))

    expect(updateNotificationPreferencesRequestSchema.parse({ items })).toEqual({
      items,
    })
  })

  test('accepts a part of the types and an empty list', () => {
    const part = { items: [{ type: 'comment_mention', enabled: false }] }

    expect(updateNotificationPreferencesRequestSchema.safeParse(part).success).toBe(
      true,
    )
    expect(
      updateNotificationPreferencesRequestSchema.safeParse({ items: [] }).success,
    ).toBe(true)
  })

  test.each([
    ['no items', {}],
    ['items that are not a list', { items: 'all' }],
    ['an unknown type', { items: [{ type: 'weekly_digest', enabled: true }] }],
    [
      'an enabled flag that is not a boolean',
      { items: [{ type: 'task_assigned', enabled: 'yes' }] },
    ],
    ['a missing enabled flag', { items: [{ type: 'task_assigned' }] }],
    [
      'a type listed twice',
      {
        items: [
          { type: 'task_assigned', enabled: true },
          { type: 'task_assigned', enabled: false },
        ],
      },
    ],
  ])('rejects %s', (_name, body) => {
    expect(updateNotificationPreferencesRequestSchema.safeParse(body).success).toBe(
      false,
    )
  })
})
