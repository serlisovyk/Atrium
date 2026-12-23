import {
  WORKSPACE_ROLE,
  type TaskAttachment,
  type WorkspaceRole,
} from '@atrium/shared'

export function canRemoveAttachment(
  role: WorkspaceRole,
  userId: string | undefined,
  attachment: TaskAttachment,
  isArchived: boolean,
) {
  if (isArchived) return false

  if (role !== WORKSPACE_ROLE.GUEST) return true

  return userId !== undefined && attachment.createdBy?.id === userId
}
