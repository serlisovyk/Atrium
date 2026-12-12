import type { Task } from '@atrium/shared'

export interface TaskTitleProps {
  task: Task
  projectKey: string
  canEdit: boolean
}
