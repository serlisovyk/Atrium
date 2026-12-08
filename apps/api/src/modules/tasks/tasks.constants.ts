import { STATUS_CATEGORY, WORKSPACE_ROLE } from '@atrium/shared'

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

export const TASK_EDITOR_ROLES = [
  WORKSPACE_ROLE.OWNER,
  WORKSPACE_ROLE.ADMIN,
  WORKSPACE_ROLE.MEMBER,
] as const

export const NEW_TASK_CATEGORIES = [
  STATUS_CATEGORY.BACKLOG,
  STATUS_CATEGORY.UNSTARTED,
] as const

export const INVALID_PARENT_MESSAGE =
  'The parent must be a task of this project that is not a subtask, and a task with subtasks cannot become one'

export const INVALID_ASSIGNEE_MESSAGE =
  'The assignee must be someone who can see this project'

export const NO_OPEN_STATUS_MESSAGE = 'The project has no open status for a new task'
