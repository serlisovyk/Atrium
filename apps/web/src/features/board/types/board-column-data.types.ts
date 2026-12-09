import type { Member, Status, Task } from '@atrium/shared'

export interface BoardCardData {
  task: Task
  assignee: Member | undefined
}

export interface BoardColumnData {
  status: Status
  cards: readonly BoardCardData[]
}
