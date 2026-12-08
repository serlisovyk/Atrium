export const TASK_NOT_FOUND_MESSAGE = 'Task not found'

export const TASK_SELECT = {
  id: true,
  number: true,
  title: true,
  description: true,
  statusId: true,
  assigneeId: true,
  creatorId: true,
  dueDate: true,
  estimateMinutes: true,
  priority: true,
  parentId: true,
  closedAt: true,
  createdAt: true,
  updatedAt: true,
} as const

export const TASK_ORDER = [{ rank: 'asc' }, { id: 'asc' }] as const

export const NO_SUBTASKS = { done: 0, total: 0 } as const

export const DATE_ONLY_LENGTH = 10
