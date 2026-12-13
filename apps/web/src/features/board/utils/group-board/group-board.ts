import type { Label, Member, Status, Task } from '@atrium/shared'
import { isOverdue } from '@features/tasks'
import type { BoardColumnData } from '../../types'

export function groupBoard(
  statuses: readonly Status[],
  tasks: readonly Task[],
  members: readonly Member[],
  labels: readonly Label[],
  now: Date,
): BoardColumnData[] {
  return statuses.map((status) => ({
    status,
    cards: tasks
      .filter(({ statusId }) => statusId === status.id)
      .map((task) => ({
        task,
        assignee: members.find(({ userId }) => userId === task.assigneeId),
        labels: task.labelIds.flatMap((labelId) => {
          return labels.filter(({ id }) => id === labelId)
        }),
        parentKey: tasks.find(({ id }) => id === task.parentId)?.key,
        isOverdue: isOverdue(task.dueDate, task.closedAt, now),
        statusColor: status.color,
      })),
  }))
}
