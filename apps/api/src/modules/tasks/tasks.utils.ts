import type { Task } from '@atrium/shared'
import { DATE_ONLY_LENGTH } from './tasks.constants'
import type { SubtaskProgress, TaskRow } from './tasks.types'

export function toTask(
  { dueDate, closedAt, createdAt, updatedAt, ...task }: TaskRow,
  projectKey: string,
  subtaskProgress: SubtaskProgress,
): Task {
  return {
    ...task,
    key: `${projectKey}-${task.number}`,
    dueDate: dueDate?.toISOString().slice(0, DATE_ONLY_LENGTH) ?? null,
    subtaskProgress,
    closedAt: closedAt?.toISOString() ?? null,
    createdAt: createdAt.toISOString(),
    updatedAt: updatedAt.toISOString(),
  }
}

export function toDueDate(dueDate: string | null | undefined) {
  if (dueDate === null || dueDate === undefined) return dueDate

  return new Date(dueDate)
}
