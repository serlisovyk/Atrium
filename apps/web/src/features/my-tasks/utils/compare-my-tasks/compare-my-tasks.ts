import type { MyTask } from '@atrium/shared'
import { MY_TASK_KEY_COLLATOR } from '../../constants'

export function compareMyTasks(first: MyTask, second: MyTask) {
  const { dueDate: firstDue, key: firstKey } = first.task

  const { dueDate: secondDue, key: secondKey } = second.task

  if (firstDue !== null && secondDue === null) return -1

  if (firstDue === null && secondDue !== null) return 1

  if (firstDue !== null && secondDue !== null && firstDue !== secondDue) {
    return firstDue < secondDue ? -1 : 1
  }

  return MY_TASK_KEY_COLLATOR.compare(firstKey, secondKey)
}
