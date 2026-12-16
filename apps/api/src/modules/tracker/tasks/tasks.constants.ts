import { WORKSPACE_ROLE } from '@atrium/shared'

export const TASK_NOT_FOUND_MESSAGE = 'Task not found'

export const TASK_NOT_IN_TRASH_MESSAGE = 'The task is not in the trash'

export const PARENT_IN_TRASH_MESSAGE =
  'The parent of the subtask is in the trash: restore the parent first'

export const ACTIVE_TASK = { deletedAt: null } as const

export const TASK_RESTORATION = { deletedAt: null, deletedById: null } as const

export const TRASH_ORDER = [{ deletedAt: 'desc' }, { id: 'desc' }] as const

export const TRASHED_TASK_SELECT = {
  id: true,
  number: true,
  title: true,
  parentId: true,
  creatorId: true,
  deletedAt: true,
  deletedById: true,
  parent: { select: { number: true, deletedAt: true } },
} as const

export const TASK_REF_SELECT = {
  id: true,
  number: true,
  title: true,
  project: { select: { key: true } },
} as const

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
  points: true,
  sprintId: true,
  priority: true,
  parentId: true,
  closedAt: true,
  createdAt: true,
  updatedAt: true,
  labels: { select: { labelId: true } },
  parent: { select: { number: true } },
} as const

export const TASK_NOTIFICATION_SELECT = {
  id: true,
  projectId: true,
  assigneeId: true,
  creatorId: true,
  project: { select: { workspaceId: true } },
} as const

export const TASK_HISTORY_SELECT = {
  ...TASK_SELECT,
  status: { select: { category: true } },
} as const

export const TASK_CHART_SELECT = {
  id: true,
  points: true,
  sprintId: true,
  status: { select: { category: true } },
} as const

export const TASK_REPORT_SELECT = {
  id: true,
  number: true,
  title: true,
  estimateMinutes: true,
  parentId: true,
  sprintId: true,
} as const

export const TASK_ACCESS_SELECT = {
  id: true,
  creatorId: true,
  assigneeId: true,
  parentId: true,
} as const

export const TRASHED_ACCESS_SELECT = {
  ...TASK_ACCESS_SELECT,
  deletedAt: true,
  parent: { select: { deletedAt: true } },
} as const

export const RANKED_TASK_SELECT = { id: true, rank: true } as const

export const TASK_RANK_MAX_LENGTH = 24

export const INVALID_NEIGHBOUR_MESSAGE =
  'A neighbour must be another task of this project in the target status, with the one above standing above the one below'

export const TASK_ORDER = [{ rank: 'asc' }, { id: 'asc' }] as const

export const BOARD_CLOSED_DAYS = 14

export const NO_SUBTASKS = { done: 0, total: 0 } as const

export const NO_SPENT = { spentMinutes: 0, spentWithSubtasksMinutes: 0 } as const

export const SUBTASK_LINK_SELECT = { id: true, parentId: true } as const

export const TASK_EDITOR_ROLES = [
  WORKSPACE_ROLE.OWNER,
  WORKSPACE_ROLE.ADMIN,
  WORKSPACE_ROLE.MEMBER,
] as const

export const GUEST_TASK_FIELD = 'statusId'

export const TASK_FORBIDDEN_MESSAGE =
  'The role of the caller may not do this to the task'

export const LABELS_INVALID_MESSAGE = 'Every label must be a label of this project'

export const STATUS_INVALID_MESSAGE = 'The status is not a status of this project'

export const INVALID_PARENT_MESSAGE =
  'The parent must be a task of this project that is not a subtask, and a task with subtasks cannot become one'

export const INVALID_ASSIGNEE_MESSAGE =
  'The assignee must be someone who can see this project'

export const SUBTASK_SPRINT_MESSAGE =
  'A subtask is in the sprint of its parent: change the sprint of the parent'

export const SUBTASK_POINTS_MESSAGE = 'A subtask has no points of its own'

export const NO_OPEN_STATUS_MESSAGE = 'The project has no open status for a new task'

export const TASK_TIE_BREAK = { number: 'asc' } as const

export const DAYS_IN_WEEK = 7

export const SUNDAY = 0

export const MONDAY_OFFSET_OF_SUNDAY = 6

export const NUMBER_PATTERN = /^\d+$/

export const FEED_ORDER = [{ createdAt: 'desc' }, { id: 'desc' }] as const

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
