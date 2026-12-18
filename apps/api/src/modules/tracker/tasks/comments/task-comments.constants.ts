export const TASK_COMMENT_SELECT = {
  id: true,
  taskId: true,
  authorId: true,
  body: true,
  createdAt: true,
  editedAt: true,
} as const

export const TASK_COMMENT_FEED_SELECT = {
  id: true,
  authorId: true,
  body: true,
  createdAt: true,
  editedAt: true,
} as const

export const TASK_COMMENT_ORDER = [{ createdAt: 'asc' }, { id: 'asc' }] as const

export const COMMENT_NOT_FOUND_MESSAGE = 'Comment not found'

export const COMMENT_FORBIDDEN_MESSAGE =
  'The role of the caller may not do this to the comment'

export const TASK_COMMENT_BUS_EVENT = {
  CREATED: 'comment.created',
  UPDATED: 'comment.updated',
  DELETED: 'comment.deleted',
  MENTIONED: 'comment.mentioned',
} as const
