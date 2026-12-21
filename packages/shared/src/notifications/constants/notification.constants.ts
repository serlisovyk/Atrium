export const NOTIFICATION_TYPE = {
  TASK_ASSIGNED: 'task_assigned',
  TASK_STATUS_CHANGED: 'task_status_changed',
  TASK_COMMENTED: 'task_commented',
  COMMENT_MENTION: 'comment_mention',
  PROJECT_GUEST_ADDED: 'project_guest_added',
  INVITE_ACCEPTED: 'invite_accepted',
  TASK_DUE_SOON: 'task_due_soon',
  TASK_OVERDUE: 'task_overdue',
} as const

export const NOTIFICATIONS_PAGE_SIZE = 20

export const NOTIFICATION_CURSOR_SEPARATOR = '_'

export const NOTIFICATION_UNREAD_FILTER = 'true'
