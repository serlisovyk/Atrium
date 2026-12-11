import type { Task } from '@atrium/shared'
import { isOverdue } from '@features/tasks'
import type { ListLookups, TaskListRow } from '../../types'

export function toListRows(
  tasks: readonly Task[],
  lookups: ListLookups,
  now: Date,
): TaskListRow[] {
  const { statuses, members, labels, sprints } = lookups

  return tasks.map((task) => ({
    task,
    status: statuses.find(({ id }) => id === task.statusId),
    assignee: members.find(({ userId }) => userId === task.assigneeId),
    labels: task.labelIds.flatMap((labelId) => {
      return labels.filter(({ id }) => id === labelId)
    }),
    sprint: sprints.find(({ id }) => id === task.sprintId),
    isOverdue: isOverdue(task.dueDate, task.closedAt, now),
  }))
}
