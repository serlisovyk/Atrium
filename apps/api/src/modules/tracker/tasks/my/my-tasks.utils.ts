import type { MyTask } from '@atrium/shared'
import {
  MY_TASKS_CATEGORY_ORDER,
  MY_TASKS_PRIORITY_ORDER,
} from './my-tasks.constants'

function compareText(first: string, second: string): number {
  return first.localeCompare(second)
}

function compareDueDates(first: string | null, second: string | null): number {
  if (first === second) return 0

  if (first === null) return 1

  if (second === null) return -1

  return compareText(first, second)
}

function compareMyTasks(first: MyTask, second: MyTask): number {
  const byCategory =
    MY_TASKS_CATEGORY_ORDER.indexOf(first.status.category) -
    MY_TASKS_CATEGORY_ORDER.indexOf(second.status.category)

  if (byCategory !== 0) return byCategory

  const byDueDate = compareDueDates(first.task.dueDate, second.task.dueDate)

  if (byDueDate !== 0) return byDueDate

  const byPriority =
    MY_TASKS_PRIORITY_ORDER.indexOf(first.task.priority) -
    MY_TASKS_PRIORITY_ORDER.indexOf(second.task.priority)

  if (byPriority !== 0) return byPriority

  const byProject = compareText(first.project.key, second.project.key)

  if (byProject !== 0) return byProject

  const byNumber = first.task.number - second.task.number

  return byNumber
}

export function sortMyTasks(rows: readonly MyTask[]): MyTask[] {
  return rows.toSorted(compareMyTasks)
}
