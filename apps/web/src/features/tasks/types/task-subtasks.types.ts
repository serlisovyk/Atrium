import type { Status, Task } from '@atrium/shared'

export interface TaskSubtasksProps {
  task: Task
  projectKey: string
  subtasks: readonly Task[]
  statuses: readonly Status[]
  canAdd: boolean
}
