export const SOCKET_PATH = '/api/socket.io'

export const TAB_ID_HEADER = 'x-tab-id'

export const SOCKET_EVENT = {
  JOIN_WORKSPACE: 'workspace:join',
  JOIN_PROJECT: 'project:join',
  LEAVE_PROJECT: 'project:leave',
  PROJECT_PRESENCE: 'project:presence',
  WORKSPACE_UPDATED: 'workspace:updated',
  PROJECT_CREATED: 'project:created',
  PROJECT_UPDATED: 'project:updated',
  PROJECT_ARCHIVED: 'project:archived',
  PROJECT_RESTORED: 'project:restored',
  PROJECT_DELETED: 'project:deleted',
  PROJECT_RESYNC: 'project:resync',
  STATUS_CREATED: 'status:created',
  STATUS_UPDATED: 'status:updated',
  STATUS_MOVED: 'status:moved',
  STATUS_DELETED: 'status:deleted',
  LABEL_CREATED: 'label:created',
  LABEL_UPDATED: 'label:updated',
  LABEL_DELETED: 'label:deleted',
  TASK_TEMPLATE_CREATED: 'task-template:created',
  TASK_TEMPLATE_UPDATED: 'task-template:updated',
  TASK_TEMPLATE_DELETED: 'task-template:deleted',
  SPRINT_CREATED: 'sprint:created',
  SPRINT_UPDATED: 'sprint:updated',
  SPRINT_DELETED: 'sprint:deleted',
  TASK_CREATED: 'task:created',
  TASK_UPDATED: 'task:updated',
  TASK_MOVED: 'task:moved',
  TASK_DELETED: 'task:deleted',
  TASK_RESTORED: 'task:restored',
  TRASH_CHANGED: 'trash:changed',
  COMMENT_CREATED: 'comment:created',
  COMMENT_UPDATED: 'comment:updated',
  COMMENT_DELETED: 'comment:deleted',
  ATTACHMENT_ADDED: 'attachment:added',
  ATTACHMENT_REMOVED: 'attachment:removed',
  TIME_ENTRY_CREATED: 'time-entry:created',
  TIME_ENTRY_UPDATED: 'time-entry:updated',
  TIME_ENTRY_DELETED: 'time-entry:deleted',
  TIMER_STARTED: 'timer:started',
  TIMER_STOPPED: 'timer:stopped',
  ACCESS_REVOKED: 'access:revoked',
  NOTIFICATION_CREATED: 'notification:created',
  SESSION_ENDED: 'session:ended',
} as const

export const SOCKET_ERROR_CODE = {
  UNAUTHORIZED: 'UNAUTHORIZED',
  INTERNAL: 'INTERNAL',
} as const

export const SOCKET_DISCONNECT_REASON = {
  TOKEN_EXPIRED: 'token-expired',
  SESSION_REVOKED: 'session-revoked',
} as const
