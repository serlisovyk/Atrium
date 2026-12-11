import type { Task } from '@atrium/shared'

export interface TaskLabelsProps {
  task: Task
  projectKey: string
  canEdit: boolean
}
