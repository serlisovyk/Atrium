import type { TaskListRow } from './task-list-row.types'

export interface TaskCardsProps {
  rows: readonly TaskListRow[]
  projectKey: string
}
