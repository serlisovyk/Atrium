import {
  WORKSPACE_ROLE,
  type UpdateTaskRequest,
  type WorkspaceRole,
} from '@atrium/shared'
import { GUEST_TASK_FIELD } from './tasks.constants'
import type { TaskAccessRow } from './tasks.types'

export function canMoveTask(
  role: WorkspaceRole,
  userId: string,
  { assigneeId }: TaskAccessRow,
): boolean {
  return role !== WORKSPACE_ROLE.GUEST || assigneeId === userId
}

export function canUpdateTask(
  role: WorkspaceRole,
  userId: string,
  task: TaskAccessRow,
  body: UpdateTaskRequest,
): boolean {
  if (role !== WORKSPACE_ROLE.GUEST) return true

  const isStatusOnly = Object.keys(body).every((field) => field === GUEST_TASK_FIELD)

  return isStatusOnly && canMoveTask(role, userId, task)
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
