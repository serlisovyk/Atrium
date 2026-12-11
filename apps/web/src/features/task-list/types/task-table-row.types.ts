import type { TaskListRow } from './task-list-row.types'

export interface TaskTableRowProps {
  row: TaskListRow
  projectKey: string
  hasSprints: boolean
}
