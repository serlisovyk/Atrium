import type { SortDirection, TaskSort } from '@atrium/shared'
import type { TaskListColumn } from './task-list-column.types'

export interface TaskTableHeaderProps {
  column: TaskListColumn
  sort: TaskSort | undefined
  direction: SortDirection | undefined
  onSort: (column: TaskSort) => void
}
