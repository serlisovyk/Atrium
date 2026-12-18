import {
  notificationCreatedEventSchema,
  SOCKET_EVENT,
  type NotificationCreatedEvent,
  type NotificationCursor,
} from '@atrium/shared'
import type { SocketSubscription } from '@shared/realtime'

export const NOTIFICATION_COUNT_LIMIT = 99

export const NOTIFICATION_SKELETON_ROWS = 3

export const SINGLE_EVENT_COUNT = 1

export const NOTIFICATIONS_FIRST_PAGE: NotificationCursor | undefined = undefined

export const NOTIFICATION_ROW_SELECTOR = '[data-notification-row]'

export const NOTIFICATION_TEXT_TYPES = [
  'task_assigned',
  'task_status_changed',
  'task_commented',
  'comment_mention',
  'project_guest_added',
  'invite_accepted',
] as const

export const COLLAPSIBLE_NOTIFICATION_TYPES = [
  'task_assigned',
  'task_status_changed',
  'task_commented',
  'comment_mention',
] as const

export const NOTIFICATION_SUBSCRIPTIONS: readonly SocketSubscription<NotificationCreatedEvent>[] =
  [
    {
      name: SOCKET_EVENT.NOTIFICATION_CREATED,
      schema: notificationCreatedEventSchema,
    },
  ]
