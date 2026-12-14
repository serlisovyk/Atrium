import type { Task } from '@atrium/shared'

export interface TaskLinksProps {
  task: Task
  projectKey: string
  isArchived: boolean
}
