import type { Member, Status, Task } from '@atrium/shared'
import type { BoardColumnData } from '../../types'
import { isOverdue } from '../is-overdue'

export function groupBoard(
  statuses: readonly Status[],
  tasks: readonly Task[],
  members: readonly Member[],
  now: Date,
): BoardColumnData[] {
  return statuses.map((status) => ({
    status,
    cards: tasks
      .filter(({ statusId }) => statusId === status.id)
      .map((task) => ({
        task,
        assignee: members.find(({ userId }) => userId === task.assigneeId),
        parentKey: tasks.find(({ id }) => id === task.parentId)?.key,
        isOverdue: isOverdue(task.dueDate, task.closedAt, now),
      })),
  }))
}
