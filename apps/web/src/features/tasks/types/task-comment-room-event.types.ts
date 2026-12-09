import type { TaskCommentDeletedEvent, TaskCommentEvent } from '@atrium/shared'

export type TaskCommentRoomEvent = TaskCommentEvent | TaskCommentDeletedEvent
