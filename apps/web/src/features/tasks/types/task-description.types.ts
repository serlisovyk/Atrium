import type { Task } from '@atrium/shared'

export interface TaskDescriptionProps {
  task: Task
  projectKey: string
  canEdit: boolean
}
