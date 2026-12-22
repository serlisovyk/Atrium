import type { Task } from '@atrium/shared'
import type { TaskTextBase } from '../../types'

export function getExpectedUpdatedAt(task: Task | undefined, base: TaskTextBase) {
  const { field, text, updatedAt } = base

  if (task?.[field].trim() === text.trim()) return task.updatedAt

  return updatedAt
}
