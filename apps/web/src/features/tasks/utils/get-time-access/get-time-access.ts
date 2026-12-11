import { WORKSPACE_ROLE, type Task, type WorkspaceRole } from '@atrium/shared'

export function getTimeAccess(
  role: WorkspaceRole,
  userId: string | undefined,
  task: Task,
  isArchived: boolean,
) {
  if (isArchived) return false

  if (role !== WORKSPACE_ROLE.GUEST) return true

  return userId !== undefined && task.assigneeId === userId
}
