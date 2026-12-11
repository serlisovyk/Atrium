import type { Label, Member, Status, Task } from '@atrium/shared'

export interface TaskListRow {
  task: Task
  status: Status | undefined
  assignee: Member | undefined
  labels: Label[]
  isOverdue: boolean
}
