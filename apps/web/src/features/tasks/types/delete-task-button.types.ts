import type { Task } from '@atrium/shared'

export interface DeleteTaskButtonProps {
  task: Task
  projectKey: string
  subtaskCount: number
}
