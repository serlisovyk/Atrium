export const TASK_EVENT_FEED_SELECT = {
  id: true,
  actorId: true,
  type: true,
  before: true,
  after: true,
  createdAt: true,
} as const

export const TASK_COMMENT_FEED_SELECT = {
  id: true,
  authorId: true,
  body: true,
  createdAt: true,
  editedAt: true,
} as const

export const FEED_STATUS_SELECT = {
  id: true,
  name: true,
  color: true,
  category: true,
} as const

export const FEED_ORDER = [{ createdAt: 'desc' }, { id: 'desc' }] as const

export const TASK_NOT_FOUND_MESSAGE = 'Task not found'
