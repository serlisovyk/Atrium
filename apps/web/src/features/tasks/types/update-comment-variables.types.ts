import type { TaskCommentRequest } from '@atrium/shared'

export interface UpdateCommentVariables {
  commentId: string
  request: TaskCommentRequest
}
