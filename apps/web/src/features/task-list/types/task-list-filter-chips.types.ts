import type { TaskListFilterChip } from './task-list-filter-chip.types'
import type { TaskListFilterField } from './task-list-search.types'

export interface TaskListFilterChipsProps {
  chips: readonly TaskListFilterChip[]
  onRemove: (field: TaskListFilterField) => void
  onReset: () => void
}
