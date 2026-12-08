import type { Task } from '@atrium/shared'
import { TASK_NUMBER_PATTERN } from '../../constants'

export function findTask(tasks: readonly Task[], number: string) {
  if (!TASK_NUMBER_PATTERN.test(number)) return undefined

  return tasks.find((task) => task.number === Number(number))
}
