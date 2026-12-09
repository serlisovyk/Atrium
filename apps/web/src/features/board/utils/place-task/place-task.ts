import type { Task } from '@atrium/shared'
import type { BoardPlacement } from '../../types'

export function placeTask(tasks: readonly Task[], placement: BoardPlacement) {
  const { taskId, statusId, beforeId, afterId } = placement

  const task = tasks.find(({ id }) => id === taskId)

  if (!task) return [...tasks]

  const rest = tasks.filter(({ id }) => id !== taskId)
  const moved: Task = { ...task, statusId }

  const insertAt = (index: number) => [
    ...rest.slice(0, index),
    moved,
    ...rest.slice(index),
  ]

  const beforeIndex = rest.findIndex(({ id }) => id === beforeId)

  if (beforeIndex >= 0) return insertAt(beforeIndex + 1)

  const afterIndex = rest.findIndex(({ id }) => id === afterId)

  if (afterIndex >= 0) return insertAt(afterIndex)

  return insertAt(rest.length)
}
