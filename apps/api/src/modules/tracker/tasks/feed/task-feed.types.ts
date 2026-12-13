import type { Label, Status, TaskEventChange, TaskFeedUser } from '@atrium/shared'
import type { SprintRefRow } from '@modules/tracker/sprints'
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

export interface FeedTask {
  key: string
  title: string
}

export interface FeedLookups {
  users: Map<string, TaskFeedUser>
  statuses: Map<string, Status>
  labels: Map<string, Label>
  sprints: Map<string, SprintRefRow>
  tasks: Map<string, FeedTask>
}

export interface FeedReferences {
  userIds: string[]
  statusIds: string[]
  labelIds: string[]
  sprintIds: string[]
  taskIds: string[]
}
