export const SESSION_BUS_EVENT = {
  ENDED: 'session.ended',
} as const

export const NOTIFICATION_BUS_EVENT = {
  CREATED: 'notification.created',
} as const

export const LABEL_BUS_EVENT = {
  CREATED: 'label.created',
  UPDATED: 'label.updated',
  DELETED: 'label.deleted',
} as const

export const PROJECT_GUEST_BUS_EVENT = {
  ADDED: 'project.guest-added',
  REMOVED: 'project.guest-removed',
} as const

export const PROJECT_BUS_EVENT = {
  CREATED: 'project.created',
  UPDATED: 'project.updated',
  ARCHIVED: 'project.archived',
  RESTORED: 'project.restored',
  DELETED: 'project.deleted',
} as const

export const SPRINT_BUS_EVENT = {
  CREATED: 'sprint.created',
  UPDATED: 'sprint.updated',
  DELETED: 'sprint.deleted',
} as const

export const STATUS_BUS_EVENT = {
  CREATED: 'status.created',
  UPDATED: 'status.updated',
  MOVED: 'status.moved',
  DELETED: 'status.deleted',
} as const

export const TASK_TEMPLATE_BUS_EVENT = {
  CREATED: 'task-template.created',
  UPDATED: 'task-template.updated',
  DELETED: 'task-template.deleted',
} as const

export const TASK_TIMER_BUS_EVENT = {
  STARTED: 'timer.started',
  STOPPED: 'timer.stopped',
  DISCARDED: 'timer.discarded',
} as const

export const TASK_COMMENT_BUS_EVENT = {
  CREATED: 'comment.created',
  UPDATED: 'comment.updated',
  DELETED: 'comment.deleted',
  MENTIONED: 'comment.mentioned',
} as const

export const TASK_ATTACHMENT_BUS_EVENT = {
  ADDED: 'attachment.added',
  REMOVED: 'attachment.removed',
} as const

export const TASK_BUS_EVENT = {
  CREATED: 'task.created',
  UPDATED: 'task.updated',
  MOVED: 'task.moved',
  DELETED: 'task.deleted',
  RESTORED: 'task.restored',
  PURGED: 'task.purged',
  LINKED: 'task.linked',
  UNLINKED: 'task.unlinked',
} as const

export const TASK_TIME_ENTRY_BUS_EVENT = {
  CREATED: 'time-entry.created',
  UPDATED: 'time-entry.updated',
  DELETED: 'time-entry.deleted',
} as const

export const INVITE_BUS_EVENT = {
  ACCEPTED: 'invite.accepted',
} as const

export const MEMBER_BUS_EVENT = {
  ROLE_CHANGED: 'member.role-changed',
  REMOVED: 'member.removed',
} as const

export const WORKSPACE_BUS_EVENT = {
  UPDATED: 'workspace.updated',
  DELETED: 'workspace.deleted',
} as const
