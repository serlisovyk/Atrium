import type { TaskListFilterFieldView } from './task-list-filter-field-view.types'
import type { TaskListFilterField } from './task-list-search.types'

export interface TaskListFiltersPanelProps {
  fields: readonly TaskListFilterFieldView[]
  activeCount: number
  onChange: (field: TaskListFilterField, values: string[]) => void
}
