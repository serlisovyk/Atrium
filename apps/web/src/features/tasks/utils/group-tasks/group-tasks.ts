import type { Member, Status, Task } from '@atrium/shared'
import type { StatusTasks } from '../../types'

export function groupTasks(
  tasks: readonly Task[],
  statuses: readonly Status[],
  members: readonly Member[],
): StatusTasks[] {
  return statuses.flatMap((status) => {
    const items = tasks
      .filter(({ statusId }) => statusId === status.id)
      .map((task) => ({
        task,
        assignee: members.find(({ userId }) => userId === task.assigneeId),
      }))

    if (items.length === 0) return []

    return [{ status, items }]
  })
}
