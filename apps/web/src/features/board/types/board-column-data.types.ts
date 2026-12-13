import type { Label, Member, Status, Task } from '@atrium/shared'

export interface BoardCardData {
  task: Task
  assignee: Member | undefined
  labels: readonly Label[]
  parentKey: string | undefined
  isOverdue: boolean
  statusColor: Status['color']
}

export interface BoardColumnData {
  status: Status
  cards: readonly BoardCardData[]
}
