import type { Task } from '@atrium/shared'

export interface TaskTimeProps {
  task: Task
  projectKey: string
  isArchived: boolean
}
