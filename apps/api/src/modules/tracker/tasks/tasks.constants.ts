import type { OlderThanWhere, TaskPagination } from './tasks.types'

export const TASK_FORBIDDEN_MESSAGE =
  'The role of the caller may not do this to the task'

export const TASK_EDIT_CONFLICT_MESSAGE =
  'The task was changed after the version the request names: read the task again and send its new updatedAt'

export const INVALID_NEIGHBOUR_MESSAGE =
  'A neighbour must be another task of this project in the target status, with the one above standing above the one below'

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

export const WRONG_TASK_KEY_MESSAGE =
  'A task is named by the key of its project and its number, such as WEB-12'

export const DEADLINE_NEEDS_TODAY_MESSAGE =
  'The overdue and thisWeek deadlines need today, the date as YYYY-MM-DD'

export const OTHER_PROJECT_TASK_MESSAGE =
  'A parent or a neighbour must be a task of the same project'

export const NO_TASK_CHANGES_MESSAGE = 'Send at least one field to change'

export const DESCRIPTION_NEEDS_VERSION_MESSAGE =
  'Read the task with get-task first and send its updatedAt as expectedUpdatedAt: the new description replaces the old one'

export const TASK_RANK_MAX_LENGTH = 24

export const FIRST_PAGE = 1

export const TASK_ADDRESS_FIELDS: readonly string[] = [
  'slug',
  'task',
  'expectedUpdatedAt',
]

export const SUBTASKS_LISTED_MAX = 100

export const TASK_KEY_SPACING_PATTERN = /\s*-\s*/

export const BOARD_CLOSED_DAYS = 14

export const GUEST_TASK_FIELD = 'statusId'

export const NUMBER_PATTERN = /^\d+$/

export const NO_SUBTASKS = { done: 0, total: 0 } as const

export const NO_SPENT = { spentMinutes: 0, spentWithSubtasksMinutes: 0 } as const

export const NO_PAGINATION: TaskPagination = {}

export const NO_OLDER_THAN: OlderThanWhere = {}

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
  _count: { select: { attachments: true } },
} as const

export const ASSIGNED_TASK_SELECT = { ...TASK_SELECT, projectId: true } as const

export const TASK_HISTORY_SELECT = {
  ...TASK_SELECT,
  status: { select: { category: true } },
} as const

export const TASK_ACCESS_SELECT = {
  id: true,
  creatorId: true,
  assigneeId: true,
  parentId: true,
} as const

export const TASK_REF_SELECT = {
  id: true,
  number: true,
  title: true,
  project: { select: { key: true } },
} as const

export const TASK_NOTIFICATION_SELECT = {
  id: true,
  projectId: true,
  project: { select: { workspaceId: true } },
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

export const RANKED_TASK_SELECT = { id: true, rank: true } as const

export const SUBTASK_LINK_SELECT = { id: true, parentId: true } as const

export const TASK_ID_SELECT = { id: true } as const

export const TASK_SPRINT_SELECT = { sprintId: true } as const

export const TASK_PARENT_SELECT = { parentId: true } as const

export const TASK_ORDER = [{ rank: 'asc' }, { id: 'asc' }] as const

export const TASK_TIE_BREAK = { number: 'asc' } as const

export const FEED_ORDER = [{ createdAt: 'desc' }, { id: 'desc' }] as const

export const TASK_RANK_DESC_ORDER = [{ rank: 'desc' }, { id: 'desc' }] as const
