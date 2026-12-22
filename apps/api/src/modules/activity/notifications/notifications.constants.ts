import { NOTIFICATION_TYPE, type NotificationType } from '@atrium/shared'
import { AVATAR_FILE_SELECT } from '@modules/platform/files/avatars'

export const NOTIFICATION_NOT_FOUND_MESSAGE = 'Notification not found'

export const UNKNOWN_NOTIFY_JOB_MESSAGE = 'Unknown notify job'

export const JOB_ID_SEPARATOR = '_'

export const TARGET_KEY_SEPARATOR = '|'

export const NEW_NOTIFICATION_COUNT = 1

export const NO_NOTIFICATION_DATA = {}

export const NOTIFICATION_SELECT = {
  id: true,
  type: true,
  data: true,
  readAt: true,
  createdAt: true,
  actor: {
    select: { id: true, name: true, avatarFile: AVATAR_FILE_SELECT },
  },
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

export const NOTIFICATION_REF_SELECT = {
  id: true,
  userId: true,
  type: true,
} as const

export const UNREAD_NOTIFICATION_SELECT = {
  id: true,
  userId: true,
  type: true,
  taskId: true,
  data: true,
} as const

export const NOTIFICATION_ORDER = [{ createdAt: 'desc' }, { id: 'desc' }] as const

export const NOTIFY_QUEUE = 'notify'

export const UNCOLLAPSED_NOTIFICATION_TYPES: readonly NotificationType[] = [
  NOTIFICATION_TYPE.TASK_DUE_SOON,
  NOTIFICATION_TYPE.TASK_OVERDUE,
]
