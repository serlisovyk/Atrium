import type { TaskFeedItem } from '@atrium/shared'

export type TaskFeedEvent = Extract<TaskFeedItem, { kind: 'event' }>

export type TaskFeedComment = Extract<TaskFeedItem, { kind: 'comment' }>
