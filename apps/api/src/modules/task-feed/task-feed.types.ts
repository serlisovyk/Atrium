import type { TaskEventChange } from '@atrium/shared'
import type { Prisma, SelectQuery } from '@common/prisma'
import type {
  FEED_STATUS_SELECT,
  TASK_COMMENT_FEED_SELECT,
  TASK_EVENT_FEED_SELECT,
} from './task-feed.constants'

export type TaskEventFeedRow = Prisma.TaskEventGetPayload<
  SelectQuery<typeof TASK_EVENT_FEED_SELECT>
>

export type TaskCommentFeedRow = Prisma.TaskCommentGetPayload<
  SelectQuery<typeof TASK_COMMENT_FEED_SELECT>
>

export type FeedStatusRow = Prisma.StatusGetPayload<
  SelectQuery<typeof FEED_STATUS_SELECT>
>

export interface FeedCursor {
  createdAt: Date
  id: string
}

export interface EventFeedEntry extends FeedCursor {
  kind: 'event'
  actorId: string
  change: TaskEventChange
}

export interface CommentFeedEntry extends FeedCursor {
  kind: 'comment'
  authorId: string
  body: string
  editedAt: Date | null
}

export type FeedEntry = EventFeedEntry | CommentFeedEntry

export interface FeedReferences {
  userIds: string[]
  statusIds: string[]
  labelIds: string[]
}
