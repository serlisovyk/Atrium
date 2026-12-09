import type { Task } from '@atrium/shared'
import type { BoardPlacement } from '../../types'

export function isSamePlace(tasks: readonly Task[], placement: BoardPlacement) {
  const { taskId, statusId, beforeId, afterId } = placement

  const column = tasks.filter((task) => task.statusId === statusId)
  const index = column.findIndex(({ id }) => id === taskId)

  if (index < 0) return false

  const isAfterBefore = (column[index - 1]?.id ?? null) === beforeId
  const isBeforeAfter = (column[index + 1]?.id ?? null) === afterId

  return isAfterBefore && isBeforeAfter
}
