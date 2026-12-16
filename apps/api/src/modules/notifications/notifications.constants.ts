export const NOTIFICATION_SELECT = {
  id: true,
  type: true,
  data: true,
  readAt: true,
  createdAt: true,
  actor: { select: { id: true, name: true } },
  workspace: { select: { id: true, slug: true, name: true } },
  project: { select: { id: true, key: true, name: true } },
  task: {
    select: {
      id: true,
      number: true,
      title: true,
      deletedAt: true,
      project: { select: { key: true } },
    },
  },
} as const

export const NOTIFICATION_ORDER = [{ createdAt: 'desc' }, { id: 'desc' }] as const

export const NOTIFICATION_NOT_FOUND_MESSAGE = 'Notification not found'

export const NOTIFY_QUEUE = 'notify'

export const JOB_ID_SEPARATOR = '_'

export const IDLE_POLL_MS = 50

export const IDLE_TIMEOUT_MS = 30_000

export const QUEUE_NOT_EMPTY_MESSAGE = 'The notify queue did not empty in time'

export const NOTIFICATION_BUS_EVENT = {
  CREATED: 'notification.created',
} as const

export const NOTIFICATION_REF_SELECT = {
  id: true,
  userId: true,
  type: true,
} as const

export const UNREAD_NOTIFICATION_SELECT = {
  id: true,
  userId: true,
  data: true,
} as const

export const TARGET_KEY_SEPARATOR = '|'

export const NEW_NOTIFICATION_COUNT = 1
