import type { MyTask } from '@atrium/shared'
import { isOverdue } from '@features/tasks'
import { MY_TASK_GROUPS } from '../../constants'
import type { MyTaskGroup, MyTaskItem } from '../../types'

export function toMyTaskGroups(
  myTasks: readonly MyTask[],
  now: Date,
): MyTaskGroup[] {
  const groups = MY_TASK_GROUPS.map(({ id, categories, labelKey }) => {
    const inGroup = myTasks.filter(({ status }) =>
      categories.includes(status.category),
    )

    const items = inGroup.map((myTask): MyTaskItem => {
      const { dueDate, closedAt } = myTask.task

      return { myTask, isOverdue: isOverdue(dueDate, closedAt, now) }
    })

    return { id, labelKey, items }
  })

  const filledGroups = groups.filter(({ items }) => items.length > 0)

  return filledGroups
}
