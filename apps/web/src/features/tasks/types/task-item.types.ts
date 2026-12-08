import type { Member, Status, Task } from '@atrium/shared'

export interface TaskItem {
  task: Task
  assignee: Member | undefined
}

export interface StatusTasks {
  status: Status
  items: readonly TaskItem[]
}
