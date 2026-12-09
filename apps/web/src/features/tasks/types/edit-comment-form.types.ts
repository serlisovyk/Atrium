import type { CommentFormProps } from './comment-form.types'
import type { TaskFeedComment } from './task-feed-item.types'

export interface EditCommentFormProps extends CommentFormProps {
  comment: TaskFeedComment
  onClose: () => void
}
