import type { Task } from '@atrium/shared'
import type { BoardPlacement } from '../../types'

export function canPlaceTask(tasks: readonly Task[], placement: BoardPlacement) {
  const { taskId, beforeId, afterId } = placement

  const ids = tasks.map(({ id }) => id)

  const hasTask = ids.includes(taskId)
  const hasCardAbove = beforeId === null || ids.includes(beforeId)
  const hasCardBelow = afterId === null || ids.includes(afterId)

  return hasTask && hasCardAbove && hasCardBelow
}
