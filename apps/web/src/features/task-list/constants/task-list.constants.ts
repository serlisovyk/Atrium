import { ArrowDown, ArrowUp } from 'lucide-react'
import { TASK_DEADLINE_FILTER, TASK_SORT } from '@atrium/shared'
import { PROJECT_VIEW } from '@shared/constants'

export const SEARCH_VIEWS = [
  PROJECT_VIEW.LIST,
  PROJECT_VIEW.BACKLOG,
  PROJECT_VIEW.TIME,
] as const

export const NO_PERIOD = { from: undefined, to: undefined }

export const CLEARED_VIEW_PARAMS = {
  sprint: undefined,
  from: undefined,
  to: undefined,
}

export const SEARCH_DEBOUNCE_MS = 300

export const FILTER_CHIP_VALUES_MAX = 2

export const FILTER_KEYS = [
  'statusId',
  'assignee',
  'labelId',
  'priority',
  'deadline',
  'sprint',
  'search',
] as const

export const TABLE_QUERY = '(width >= 64rem)'

export const TASK_LIST_SKELETON_ROWS = 8

export const TASK_LIST_COLUMNS = [
  { id: 'key', labelKey: 'taskList.columns.key', sort: TASK_SORT.NUMBER },
  { id: 'title', labelKey: 'tasks.fields.title', sort: TASK_SORT.TITLE },
  { id: 'status', labelKey: 'tasks.fields.status', sort: TASK_SORT.STATUS },
  { id: 'assignee', labelKey: 'tasks.fields.assignee', sort: undefined },
  { id: 'priority', labelKey: 'tasks.fields.priority', sort: TASK_SORT.PRIORITY },
  { id: 'dueDate', labelKey: 'tasks.fields.dueDate', sort: TASK_SORT.DUE_DATE },
  { id: 'estimate', labelKey: 'tasks.fields.estimate', sort: TASK_SORT.ESTIMATE },
  { id: 'points', labelKey: 'tasks.fields.points', sort: undefined },
  { id: 'sprint', labelKey: 'tasks.fields.sprint', sort: undefined },
  { id: 'labels', labelKey: 'tasks.fields.labels', sort: undefined },
] as const

export const FILTER_FIELDS = [
  { field: 'statusId', labelKey: 'tasks.fields.status' },
  { field: 'assignee', labelKey: 'tasks.fields.assignee' },
  { field: 'labelId', labelKey: 'tasks.fields.labels' },
  { field: 'priority', labelKey: 'tasks.fields.priority' },
  { field: 'deadline', labelKey: 'tasks.fields.dueDate' },
  { field: 'sprint', labelKey: 'tasks.fields.sprint' },
] as const

export const SPRINT_COLUMN_ID = 'sprint'

export const SPRINT_FILTER_FIELD = 'sprint'

export const SORT_ICONS = {
  ascending: ArrowUp,
  descending: ArrowDown,
} as const

export const DEADLINE_OPTIONS = [
  {
    value: TASK_DEADLINE_FILTER.OVERDUE,
    labelKey: 'taskList.filters.deadline.overdue',
  },
  {
    value: TASK_DEADLINE_FILTER.THIS_WEEK,
    labelKey: 'taskList.filters.deadline.thisWeek',
  },
  { value: TASK_DEADLINE_FILTER.NONE, labelKey: 'taskList.filters.deadline.none' },
] as const
