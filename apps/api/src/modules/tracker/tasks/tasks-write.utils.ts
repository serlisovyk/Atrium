import type { StatusCategory, Task } from '@atrium/shared'
import { toClosedAt } from './tasks-closed.utils'
import type { TaskRow } from './tasks.types'

export function toUpdateClosedAt(
  statusId: string | undefined,
  category: StatusCategory,
  prior: Pick<TaskRow, 'closedAt'>,
  now: Date,
): Date | null | undefined {
  if (statusId === undefined) return undefined

  return toClosedAt(category, prior.closedAt, now)
}

export function toPoints(
  points: Task['points'] | undefined,
  parentId: string | null | undefined,
): Task['points'] | undefined {
  if (parentId) return null

  return points
}

export function toParentId(
  requested: string | null | undefined,
  current: string | null,
): string | null {
  if (requested === undefined) return current

  return requested
}

export function toDueDate(dueDate: string | null | undefined) {
  if (dueDate === null || dueDate === undefined) return dueDate

  return new Date(dueDate)
}
