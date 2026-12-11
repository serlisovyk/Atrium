import type { TaskEventChange } from '@atrium/shared'
import type { FeedCursor } from '../tasks.types'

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
  sprintIds: string[]
}
