import type { Member, Status, Task } from '@atrium/shared'
import type { BoardColumnData } from '../../types'

export function groupBoard(
  statuses: readonly Status[],
  tasks: readonly Task[],
  members: readonly Member[],
): BoardColumnData[] {
  return statuses.map((status) => ({
    status,
    cards: tasks
      .filter(({ statusId }) => statusId === status.id)
      .map((task) => ({
        task,
        assignee: members.find(({ userId }) => userId === task.assigneeId),
      })),
  }))
}
