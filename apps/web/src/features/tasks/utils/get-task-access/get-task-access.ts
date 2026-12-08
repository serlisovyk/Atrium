import { WORKSPACE_ROLE, type Task, type WorkspaceRole } from '@atrium/shared'
import type { TaskAccess } from '../../types'

const NO_ACCESS: TaskAccess = {
  canEdit: false,
  canChangeStatus: false,
  canDelete: false,
  canAddSubtask: false,
}

export function getTaskAccess(
  role: WorkspaceRole,
  userId: string | undefined,
  task: Task,
  isArchived: boolean,
): TaskAccess {
  if (isArchived) return NO_ACCESS

  if (role === WORKSPACE_ROLE.GUEST) {
    return { ...NO_ACCESS, canChangeStatus: userId === task.assigneeId }
  }

  const isManager = role === WORKSPACE_ROLE.OWNER || role === WORKSPACE_ROLE.ADMIN

  return {
    canEdit: true,
    canChangeStatus: true,
    canDelete: isManager || userId === task.creatorId,
    canAddSubtask: true,
  }
}
