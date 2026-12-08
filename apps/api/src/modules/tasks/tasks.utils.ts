import {
  WORKSPACE_ROLE,
  type Task,
  type UpdateTaskRequest,
  type WorkspaceRole,
} from '@atrium/shared'
import { DATE_ONLY_LENGTH, GUEST_TASK_FIELD } from './tasks.constants'
import type { SubtaskProgress, TaskAccessRow, TaskRow } from './tasks.types'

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

export function canUpdateTask(
  role: WorkspaceRole,
  userId: string,
  { assigneeId }: TaskAccessRow,
  body: UpdateTaskRequest,
): boolean {
  if (role !== WORKSPACE_ROLE.GUEST) return true

  const isStatusOnly = Object.keys(body).every((field) => field === GUEST_TASK_FIELD)

  return isStatusOnly && assigneeId === userId
}

export function canDeleteTask(
  role: WorkspaceRole,
  userId: string,
  { creatorId }: TaskAccessRow,
): boolean {
  switch (role) {
    case WORKSPACE_ROLE.OWNER:
    case WORKSPACE_ROLE.ADMIN:
      return true
    case WORKSPACE_ROLE.MEMBER:
      return creatorId === userId
    default:
      return false
  }
}

export function toDueDate(dueDate: string | null | undefined) {
  if (dueDate === null || dueDate === undefined) return dueDate

  return new Date(dueDate)
}
