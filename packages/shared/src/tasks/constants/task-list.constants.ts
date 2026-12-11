export const TASK_SORT = {
  NUMBER: 'number',
  TITLE: 'title',
  STATUS: 'status',
  PRIORITY: 'priority',
  DUE_DATE: 'dueDate',
  ESTIMATE: 'estimate',
  CREATED_AT: 'createdAt',
  UPDATED_AT: 'updatedAt',
} as const

export const SORT_DIRECTION = {
  ASC: 'asc',
  DESC: 'desc',
} as const

export const TASK_DEADLINE_FILTER = {
  OVERDUE: 'overdue',
  THIS_WEEK: 'thisWeek',
  NONE: 'none',
} as const

export const TASK_ASSIGNEE_FILTER = {
  ME: 'me',
  NONE: 'none',
} as const

export const TASK_SPRINT_FILTER = {
  NONE: 'none',
  ACTIVE: 'active',
  ALL: 'all',
} as const

export const DEADLINES_NEEDING_TODAY: readonly string[] = [
  TASK_DEADLINE_FILTER.OVERDUE,
  TASK_DEADLINE_FILTER.THIS_WEEK,
]

export const VALUE_SEPARATOR = ','

export const TASKS_FILTER_VALUES_MAX = 50

export const TASKS_SEARCH_MAX_LENGTH = 100

export const TASKS_PAGE_MAX = 10_000

export const TASKS_PAGE_SIZE_DEFAULT = 50

export const TASKS_PAGE_SIZE_MAX = 100
