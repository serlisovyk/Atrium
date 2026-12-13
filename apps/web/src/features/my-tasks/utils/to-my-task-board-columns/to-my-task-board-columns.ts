import type { MyTask } from '@atrium/shared'
import { isOverdue } from '@features/tasks'
import { MY_TASK_BOARD_ORDER, MY_TASK_GROUPS } from '../../constants'
import type {
  MyTaskBoardCard,
  MyTaskBoardColumn,
  MyTaskBoardLabelKey,
} from '../../types'
import { compareMyTasks } from '../compare-my-tasks'

export function toMyTaskBoardColumns(
  myTasks: readonly MyTask[],
  now: Date,
  getName: (labelKey: MyTaskBoardLabelKey) => string,
): MyTaskBoardColumn[] {
  return MY_TASK_BOARD_ORDER.flatMap((groupId) => {
    const group = MY_TASK_GROUPS.find(({ id }) => id === groupId)

    if (!group) return []

    const { id, categories, boardLabelKey, color } = group

    const [category] = categories

    if (!category) return []

    const cards = myTasks
      .filter(({ status }) => categories.includes(status.category))
      .toSorted(compareMyTasks)
      .map(({ task, project, status }): MyTaskBoardCard => {
        return {
          task,
          project,
          statusColor: status.color,
          assignee: undefined,
          labels: [],
          parentKey: task.parentKey ?? undefined,
          isOverdue: isOverdue(task.dueDate, task.closedAt, now),
        }
      })

    const status = { id, name: getName(boardLabelKey), color, category }

    return [{ status, categories, cards }]
  })
}
