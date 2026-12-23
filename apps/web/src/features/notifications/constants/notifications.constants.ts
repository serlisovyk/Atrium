import {
  notificationCreatedEventSchema,
  NOTIFICATION_TYPE,
  SOCKET_EVENT,
  type NotificationCreatedEvent,
  type Notification,
  type NotificationCursor,
} from '@atrium/shared'
import type { SocketSubscription } from '@shared/realtime'
import type { NotificationSettingsGroupDefinition } from '../types'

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
  'task_due_soon',
  'task_overdue',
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

export const NOTIFICATION_SETTINGS_SKELETON_ROWS = 4

export const NOTIFICATION_SETTINGS_GROUPS: readonly NotificationSettingsGroupDefinition[] =
  [
    {
      id: 'tasks',
      types: [
        NOTIFICATION_TYPE.TASK_ASSIGNED,
        NOTIFICATION_TYPE.TASK_STATUS_CHANGED,
        NOTIFICATION_TYPE.TASK_COMMENTED,
        NOTIFICATION_TYPE.TASK_DUE_SOON,
        NOTIFICATION_TYPE.TASK_OVERDUE,
      ],
      isAdminOnly: false,
    },
    {
      id: 'mentions',
      types: [NOTIFICATION_TYPE.COMMENT_MENTION],
      isAdminOnly: false,
    },
    {
      id: 'access',
      types: [NOTIFICATION_TYPE.PROJECT_GUEST_ADDED],
      isAdminOnly: false,
    },
    {
      id: 'admin',
      types: [NOTIFICATION_TYPE.INVITE_ACCEPTED],
      isAdminOnly: true,
    },
  ]

export const AUTOMATIC_NOTIFICATION_TYPES: readonly Notification['type'][] = [
  NOTIFICATION_TYPE.TASK_DUE_SOON,
  NOTIFICATION_TYPE.TASK_OVERDUE,
]
