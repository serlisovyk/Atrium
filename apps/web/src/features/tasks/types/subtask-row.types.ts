import type { Task } from '@atrium/shared'

export interface SubtaskRowProps {
  subtask: Task
  projectKey: string
  statusName: string
}
