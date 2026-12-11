import {
  TASK_EVENT_TYPE,
  TASK_FEED_CURSOR_SEPARATOR,
  TASK_FEED_ITEM_KIND,
  taskEventChangeSchema,
  type Label,
  type Status,
  type TaskEventChange,
  type TaskFeedCursor,
  type TaskFeedItem,
  type TaskFeedUser,
} from '@atrium/shared'
import type { UserSummaryRow } from '@modules/identity/users'
import type { StatusRow } from '@modules/tracker/statuses'
import type {
  CommentFeedEntry,
  EventFeedEntry,
  FeedCursor,
  FeedEntry,
  FeedReferences,
  TaskCommentFeedRow,
  TaskEventFeedRow,
} from './task-feed.types'

export function encodeFeedCursor({ createdAt, id }: FeedCursor): TaskFeedCursor {
  return `${createdAt.toISOString()}${TASK_FEED_CURSOR_SEPARATOR}${id}` as const
}

export function decodeFeedCursor(cursor: string): FeedCursor {
  const [createdAt = '', id = ''] = cursor.split(TASK_FEED_CURSOR_SEPARATOR)

  return { createdAt: new Date(createdAt), id }
}

export function toOlderThan({ createdAt, id }: FeedCursor) {
  return {
    OR: [
      { createdAt: { lt: createdAt } },
      { createdAt: { equals: createdAt }, id: { lt: id } },
    ],
  }
}

export function toEventEntry({
  id,
  actorId,
  type,
  before,
  after,
  createdAt,
}: TaskEventFeedRow): EventFeedEntry {
  const change = taskEventChangeSchema.parse({ type, before, after })

  return { kind: TASK_FEED_ITEM_KIND.EVENT, id, createdAt, actorId, change }
}

export function toCommentEntry({
  id,
  authorId,
  body,
  editedAt,
  createdAt,
}: TaskCommentFeedRow): CommentFeedEntry {
  return {
    kind: TASK_FEED_ITEM_KIND.COMMENT,
    id,
    createdAt,
    authorId,
    body,
    editedAt,
  }
}

function compareNewestFirst(first: FeedEntry, second: FeedEntry): number {
  const byTime = second.createdAt.getTime() - first.createdAt.getTime()

  if (byTime !== 0) return byTime

  if (first.id === second.id) return 0

  return first.id < second.id ? 1 : -1
}

export function mergeFeedEntries(
  events: readonly EventFeedEntry[],
  comments: readonly CommentFeedEntry[],
  size: number,
): FeedEntry[] {
  return [...events, ...comments].toSorted(compareNewestFirst).slice(0, size)
}

function referencesOfChange(change: TaskEventChange): FeedReferences {
  switch (change.type) {
    case TASK_EVENT_TYPE.STATUS_CHANGED:
      return {
        userIds: [],
        statusIds: [change.before.statusId, change.after.statusId],
        labelIds: [],
      }
    case TASK_EVENT_TYPE.ASSIGNEE_CHANGED:
      return {
        userIds: [change.before.assigneeId, change.after.assigneeId].filter(
          (id) => id !== null,
        ),
        statusIds: [],
        labelIds: [],
      }
    case TASK_EVENT_TYPE.LABELS_CHANGED:
      return {
        userIds: [],
        statusIds: [],
        labelIds: [...change.before.labelIds, ...change.after.labelIds],
      }
    default:
      return { userIds: [], statusIds: [], labelIds: [] }
  }
}

function referencesOf(entry: FeedEntry): FeedReferences {
  if (entry.kind === TASK_FEED_ITEM_KIND.COMMENT) {
    return { userIds: [entry.authorId], statusIds: [], labelIds: [] }
  }

  const { userIds, ...rest } = referencesOfChange(entry.change)

  return { userIds: [entry.actorId, ...userIds], ...rest }
}

export function collectReferences(entries: readonly FeedEntry[]): FeedReferences {
  const references = entries.map(referencesOf)

  return {
    userIds: [...new Set(references.flatMap(({ userIds }) => userIds))],
    statusIds: [...new Set(references.flatMap(({ statusIds }) => statusIds))],
    labelIds: [...new Set(references.flatMap(({ labelIds }) => labelIds))],
  }
}

export function toFeedUsers(rows: readonly UserSummaryRow[]) {
  return new Map<string, TaskFeedUser>(
    rows.map(({ id, name }) => [id, { id, name }]),
  )
}

export function toFeedStatuses(rows: readonly StatusRow[]) {
  return new Map<string, Status>(rows.map((row) => [row.id, row]))
}

export function toFeedLabels(rows: readonly Label[]) {
  return new Map<string, Label>(rows.map((row) => [row.id, row]))
}

function toLabels(ids: readonly string[], labels: Map<string, Label>): Label[] {
  return ids.flatMap((id) => labels.get(id) ?? [])
}

function resolveChange(
  change: TaskEventChange,
  users: Map<string, TaskFeedUser>,
  statuses: Map<string, Status>,
  labels: Map<string, Label>,
) {
  switch (change.type) {
    case TASK_EVENT_TYPE.STATUS_CHANGED:
      return {
        type: change.type,
        before: {
          category: change.before.category,
          status: statuses.get(change.before.statusId) ?? null,
        },
        after: {
          category: change.after.category,
          status: statuses.get(change.after.statusId) ?? null,
        },
      }
    case TASK_EVENT_TYPE.ASSIGNEE_CHANGED:
      return {
        type: change.type,
        before: {
          assigneeId: change.before.assigneeId,
          assignee: users.get(change.before.assigneeId ?? '') ?? null,
        },
        after: {
          assigneeId: change.after.assigneeId,
          assignee: users.get(change.after.assigneeId ?? '') ?? null,
        },
      }
    case TASK_EVENT_TYPE.LABELS_CHANGED:
      return {
        type: change.type,
        before: { labels: toLabels(change.before.labelIds, labels) },
        after: { labels: toLabels(change.after.labelIds, labels) },
      }
    default:
      return change
  }
}

export function toFeedItem(
  entry: FeedEntry,
  users: Map<string, TaskFeedUser>,
  statuses: Map<string, Status>,
  labels: Map<string, Label>,
): TaskFeedItem {
  const createdAt = entry.createdAt.toISOString()

  if (entry.kind === TASK_FEED_ITEM_KIND.COMMENT) {
    return {
      kind: entry.kind,
      id: entry.id,
      createdAt,
      editedAt: entry.editedAt?.toISOString() ?? null,
      author: users.get(entry.authorId) ?? null,
      body: entry.body,
    }
  }

  return {
    kind: entry.kind,
    id: entry.id,
    createdAt,
    actor: users.get(entry.actorId) ?? null,
    ...resolveChange(entry.change, users, statuses, labels),
  }
}
