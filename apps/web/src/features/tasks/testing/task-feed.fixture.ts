import type { TaskFeedItem } from '@atrium/shared'
import { ADMIN_MEMBER, OWNER_MEMBER } from '@features/members/testing'
import type { TaskFeedComment, TaskFeedEvent } from '../types'
import { IN_PROGRESS_STATUS, TODO_STATUS } from './task.fixture'

export const FEED_ADA = { id: OWNER_MEMBER.userId, name: OWNER_MEMBER.name }

export const FEED_GRACE = { id: ADMIN_MEMBER.userId, name: ADMIN_MEMBER.name }

export const CREATED_EVENT: TaskFeedEvent = {
  kind: 'event',
  id: 'd0000000-0000-4000-8000-000000000001',
  createdAt: '2026-12-08T10:00:00.000Z',
  actor: FEED_ADA,
  type: 'created',
  before: null,
  after: null,
}

export const STATUS_EVENT: TaskFeedEvent = {
  kind: 'event',
  id: 'd0000000-0000-4000-8000-000000000002',
  createdAt: '2026-12-09T08:00:00.000Z',
  actor: FEED_GRACE,
  type: 'status_changed',
  before: { category: TODO_STATUS.category, status: TODO_STATUS },
  after: { category: IN_PROGRESS_STATUS.category, status: IN_PROGRESS_STATUS },
}

export const OWN_COMMENT: TaskFeedComment = {
  kind: 'comment',
  id: 'd0000000-0000-4000-8000-000000000003',
  createdAt: '2026-12-09T09:00:00.000Z',
  editedAt: null,
  author: FEED_ADA,
  body: 'Looks **good**',
}

export const OTHER_COMMENT: TaskFeedComment = {
  kind: 'comment',
  id: 'd0000000-0000-4000-8000-000000000004',
  createdAt: '2026-12-09T10:00:00.000Z',
  editedAt: null,
  author: FEED_GRACE,
  body: 'Please add a test',
}

export const FEED: readonly TaskFeedItem[] = [
  CREATED_EVENT,
  STATUS_EVENT,
  OWN_COMMENT,
  OTHER_COMMENT,
]
