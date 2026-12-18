import {
  findMentionedUserIds,
  WORKSPACE_ROLE,
  type TaskComment,
  type WorkspaceRole,
} from '@atrium/shared'
import type { TaskCommentRow } from './task-comments.types'

export function toTaskComment(row: TaskCommentRow): TaskComment {
  const { createdAt, editedAt, ...comment } = row

  return {
    ...comment,
    createdAt: createdAt.toISOString(),
    editedAt: editedAt?.toISOString() ?? null,
  }
}

export function findNewMentionIds(
  body: string,
  previousBody: string,
  authorId: string,
): string[] {
  const previousIds = new Set(findMentionedUserIds(previousBody))

  return findMentionedUserIds(body).filter(
    (userId) => userId !== authorId && !previousIds.has(userId),
  )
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
