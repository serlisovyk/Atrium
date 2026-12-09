import { WORKSPACE_ROLE, type WorkspaceRole } from '@atrium/shared'
import type { CommentAccess, TaskFeedComment } from '../../types'

const NO_ACCESS: CommentAccess = { canEdit: false, canDelete: false }

export function getCommentAccess(
  role: WorkspaceRole,
  userId: string | undefined,
  comment: TaskFeedComment,
  isArchived: boolean,
): CommentAccess {
  if (isArchived) return NO_ACCESS

  const isAuthor = userId !== undefined && comment.author?.id === userId

  if (isAuthor) return { canEdit: true, canDelete: true }

  const isManager = role === WORKSPACE_ROLE.OWNER || role === WORKSPACE_ROLE.ADMIN

  return { canEdit: false, canDelete: isManager }
}
