import type { Label, Member, Sprint, Status, Task } from '@atrium/shared'

export interface TaskListRow {
  task: Task
  status: Status | undefined
  assignee: Member | undefined
  labels: Label[]
  sprint: Sprint | undefined
  isOverdue: boolean
}
