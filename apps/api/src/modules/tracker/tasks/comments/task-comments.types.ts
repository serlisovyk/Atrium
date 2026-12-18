import type { TaskComment } from '@atrium/shared'
import type { Prisma, SelectQuery } from '@common/prisma'
import type {
  TASK_COMMENT_FEED_SELECT,
  TASK_COMMENT_SELECT,
} from './task-comments.constants'

export type TaskCommentRow = Prisma.TaskCommentGetPayload<
  SelectQuery<typeof TASK_COMMENT_SELECT>
>

export type TaskCommentFeedRow = Prisma.TaskCommentGetPayload<
  SelectQuery<typeof TASK_COMMENT_FEED_SELECT>
>

export interface TaskCommentChangedPayload {
  projectId: string
  taskId: string
  comment: TaskComment
}

export interface TaskCommentMentionedPayload {
  projectId: string
  taskId: string
  commentId: string
  authorId: string
  editedAt: string | null
  userIds: string[]
}

export interface TaskCommentDeletedPayload {
  projectId: string
  taskId: string
  commentId: string
}
