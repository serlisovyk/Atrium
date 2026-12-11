import type { Label, Member, Status, Task } from '@atrium/shared'
import { isOverdue } from '@features/tasks'
import type { TaskListRow } from '../../types'

export function toListRows(
  tasks: readonly Task[],
  statuses: readonly Status[],
  members: readonly Member[],
  labels: readonly Label[],
  now: Date,
): TaskListRow[] {
  return tasks.map((task) => ({
    task,
    status: statuses.find(({ id }) => id === task.statusId),
    assignee: members.find(({ userId }) => userId === task.assigneeId),
    labels: task.labelIds.flatMap((labelId) => {
      return labels.filter(({ id }) => id === labelId)
    }),
    isOverdue: isOverdue(task.dueDate, task.closedAt, now),
  }))
}
