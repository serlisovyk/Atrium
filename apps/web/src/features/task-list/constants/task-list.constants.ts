import { ArrowDown, ArrowUp } from 'lucide-react'
import { TASK_SORT } from '@atrium/shared'

export const PROJECT_VIEW = {
  BOARD: 'board',
  LIST: 'list',
} as const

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
  { id: 'labels', labelKey: 'tasks.fields.labels', sort: undefined },
] as const

export const SORT_ICONS = {
  ascending: ArrowUp,
  descending: ArrowDown,
} as const
