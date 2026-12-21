import { describe, expect, test } from 'vitest'
import { DEFAULT_NOTIFICATION_ICON, NOTIFICATION_ICONS } from '../../constants'
import { getNotificationIcon } from './get-notification-icon'

describe('getNotificationIcon', () => {
  test('gives each known type its own icon', () => {
    expect(getNotificationIcon('task_assigned').icon).toBe(
      NOTIFICATION_ICONS.task_assigned,
    )
    expect(getNotificationIcon('invite_accepted').icon).toBe(
      NOTIFICATION_ICONS.invite_accepted,
    )
    expect(getNotificationIcon('task_due_soon').icon).toBe(
      NOTIFICATION_ICONS.task_due_soon,
    )
    expect(getNotificationIcon('task_overdue').icon).toBe(
      NOTIFICATION_ICONS.task_overdue,
    )
    expect(getNotificationIcon('comment_mention').icon).toBe(
      NOTIFICATION_ICONS.comment_mention,
    )
  })

  test('gives an unknown type the default icon', () => {
    expect(getNotificationIcon('something_new').icon).toBe(DEFAULT_NOTIFICATION_ICON)
  })
})
