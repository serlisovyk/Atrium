import { WORKSPACE_ROLE, type TrashedTask, type WorkspaceRole } from '@atrium/shared'
import { canPurgeTrash } from '../can-purge-trash'

export function canRestoreTrashedTask(
  role: WorkspaceRole,
  userId: string | undefined,
  task: TrashedTask,
  isArchived: boolean,
): boolean {
  if (isArchived) return false

  if (canPurgeTrash(role)) return true

  return role === WORKSPACE_ROLE.MEMBER && task.creatorId === userId
}
