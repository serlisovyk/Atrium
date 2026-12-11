import type { TaskListRow } from './task-list-row.types'

export interface TaskTableProps {
  rows: readonly TaskListRow[]
  projectKey: string
  hasSprints: boolean
}
