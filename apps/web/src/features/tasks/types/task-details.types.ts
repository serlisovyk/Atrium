import type { Task } from '@atrium/shared'

export interface TaskDetailsProps {
  task: Task
  projectKey: string
  isArchived: boolean
  hasSprints: boolean
}
