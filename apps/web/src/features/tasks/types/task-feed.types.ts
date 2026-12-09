import type { Task } from '@atrium/shared'

export interface TaskFeedProps {
  task: Task
  projectKey: string
  isArchived: boolean
}
