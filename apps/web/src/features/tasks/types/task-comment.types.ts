import type { TaskFeedComment } from './task-feed-item.types'
import type { TaskFeedProps } from './task-feed.types'

export interface TaskCommentProps extends TaskFeedProps {
  comment: TaskFeedComment
  isHighlighted: boolean
}
