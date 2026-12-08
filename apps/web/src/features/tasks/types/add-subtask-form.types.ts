import type { Status, Task } from '@atrium/shared'

export interface AddSubtaskFormProps {
  task: Task
  projectKey: string
  statuses: readonly Status[]
}
