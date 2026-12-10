import { WORKSPACE_ROLE, type TaskComment, type WorkspaceRole } from '@atrium/shared'
import type { TaskCommentRow } from './task-comments.types'

export function toTaskComment({
  createdAt,
  editedAt,
  ...comment
}: TaskCommentRow): TaskComment {
  return {
    ...comment,
    createdAt: createdAt.toISOString(),
    editedAt: editedAt?.toISOString() ?? null,
  }
}

export function canDeleteTaskComment(
  role: WorkspaceRole,
  userId: string,
  { authorId }: Pick<TaskCommentRow, 'authorId'>,
): boolean {
  return (
    authorId === userId ||
    role === WORKSPACE_ROLE.OWNER ||
    role === WORKSPACE_ROLE.ADMIN
  )
}
