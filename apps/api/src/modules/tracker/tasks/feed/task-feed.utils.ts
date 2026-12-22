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
import type { UserSummary } from '@modules/identity/users'
import type { SprintRefRow } from '@modules/tracker/sprints'
import type { StatusRow } from '@modules/tracker/statuses'
import { toTaskKey } from '../tasks.utils'
import type { FeedCursor, TaskRefRow } from '../tasks.types'
import type { TaskCommentFeedRow } from '../comments'
import type { TaskEventFeedRow } from '../history'
import { NO_REFERENCES } from './task-feed.constants'
import type {
  CommentFeedEntry,
  EventFeedEntry,
  FeedEntry,
  FeedLookups,
  FeedTask,
  FeedReferences,
} from './task-feed.types'

export function encodeFeedCursor(cursor: FeedCursor): TaskFeedCursor {
  const { createdAt, id } = cursor

  return `${createdAt.toISOString()}${TASK_FEED_CURSOR_SEPARATOR}${id}` as const
}

export function decodeFeedCursor(cursor: string): FeedCursor {
  const [createdAt = '', id = ''] = cursor.split(TASK_FEED_CURSOR_SEPARATOR)

  return { createdAt: new Date(createdAt), id }
}

export function toEventEntry(row: TaskEventFeedRow): EventFeedEntry {
  const { id, actorId, type, before, after, createdAt } = row

  const change = taskEventChangeSchema.parse({ type, before, after })

  return { kind: TASK_FEED_ITEM_KIND.EVENT, id, createdAt, actorId, change }
}

export function toCommentEntry(row: TaskCommentFeedRow): CommentFeedEntry {
  const { id, authorId, body, editedAt, createdAt } = row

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

  if (first.id < second.id) return 1

  return -1
}

export function mergeFeedEntries(
  events: readonly EventFeedEntry[],
  comments: readonly CommentFeedEntry[],
  size: number,
): FeedEntry[] {
  return [...events, ...comments].toSorted(compareNewestFirst).slice(0, size)
}

function toUniqueIds(ids: readonly (string | null)[]): string[] {
  const present = ids.filter((id) => id !== null)

  return [...new Set(present)]
}

function withReferences(references: Partial<FeedReferences>): FeedReferences {
  return { ...NO_REFERENCES, ...references }
}

function referencesOfChange(change: TaskEventChange): FeedReferences {
  switch (change.type) {
    case TASK_EVENT_TYPE.STATUS_CHANGED:
      return withReferences({
        statusIds: [change.before.statusId, change.after.statusId],
      })
    case TASK_EVENT_TYPE.ASSIGNEE_CHANGED:
      return withReferences({
        userIds: toUniqueIds([change.before.assigneeId, change.after.assigneeId]),
      })
    case TASK_EVENT_TYPE.LABELS_CHANGED:
      return withReferences({
        labelIds: [...change.before.labelIds, ...change.after.labelIds],
      })
    case TASK_EVENT_TYPE.SPRINT_CHANGED:
      return withReferences({
        sprintIds: toUniqueIds([change.before.sprintId, change.after.sprintId]),
      })
    case TASK_EVENT_TYPE.LINK_ADDED:
      return withReferences({ taskIds: [change.after.taskId] })
    case TASK_EVENT_TYPE.LINK_REMOVED:
      return withReferences({ taskIds: [change.before.taskId] })
    default:
      return NO_REFERENCES
  }
}

function referencesOf(entry: FeedEntry): FeedReferences {
  if (entry.kind === TASK_FEED_ITEM_KIND.COMMENT) {
    return withReferences({ userIds: [entry.authorId] })
  }

  const { userIds, ...rest } = referencesOfChange(entry.change)

  return { ...rest, userIds: [entry.actorId, ...userIds] }
}

function collectKey(
  references: readonly FeedReferences[],
  key: keyof FeedReferences,
): string[] {
  return toUniqueIds(references.flatMap((reference) => reference[key]))
}

export function collectReferences(entries: readonly FeedEntry[]): FeedReferences {
  const references = entries.map(referencesOf)

  return {
    userIds: collectKey(references, 'userIds'),
    statusIds: collectKey(references, 'statusIds'),
    labelIds: collectKey(references, 'labelIds'),
    sprintIds: collectKey(references, 'sprintIds'),
    taskIds: collectKey(references, 'taskIds'),
  }
}

function findOrNull<Value>(
  lookup: ReadonlyMap<string, Value>,
  id: string | null,
): Value | null {
  if (id === null) return null

  return lookup.get(id) ?? null
}

export function toFeedUsers(rows: readonly UserSummary[]) {
  return new Map<string, TaskFeedUser>(
    rows.map(({ id, name, avatarUrl }) => [id, { id, name, avatarUrl }]),
  )
}

export function toFeedStatuses(rows: readonly StatusRow[]) {
  return new Map<string, Status>(rows.map((row) => [row.id, row]))
}

export function toFeedLabels(rows: readonly Label[]) {
  return new Map<string, Label>(rows.map((row) => [row.id, row]))
}

export function toFeedSprints(rows: readonly SprintRefRow[]) {
  return new Map<string, SprintRefRow>(rows.map((row) => [row.id, row]))
}

export function toFeedTasks(rows: readonly TaskRefRow[]) {
  return new Map<string, FeedTask>(
    rows.map(({ id, number, title, project }) => [
      id,
      { key: toTaskKey(project.key, number), title },
    ]),
  )
}

function toLabels(ids: readonly string[], labels: Map<string, Label>): Label[] {
  return ids.flatMap((id) => labels.get(id) ?? [])
}

function resolveChange(change: TaskEventChange, lookups: FeedLookups) {
  const { users, statuses, labels, sprints, tasks } = lookups

  switch (change.type) {
    case TASK_EVENT_TYPE.STATUS_CHANGED:
      return {
        type: change.type,
        before: {
          category: change.before.category,
          status: findOrNull(statuses, change.before.statusId),
        },
        after: {
          category: change.after.category,
          status: findOrNull(statuses, change.after.statusId),
        },
      }
    case TASK_EVENT_TYPE.ASSIGNEE_CHANGED:
      return {
        type: change.type,
        before: {
          assigneeId: change.before.assigneeId,
          assignee: findOrNull(users, change.before.assigneeId),
        },
        after: {
          assigneeId: change.after.assigneeId,
          assignee: findOrNull(users, change.after.assigneeId),
        },
      }
    case TASK_EVENT_TYPE.LABELS_CHANGED:
      return {
        type: change.type,
        before: { labels: toLabels(change.before.labelIds, labels) },
        after: { labels: toLabels(change.after.labelIds, labels) },
      }
    case TASK_EVENT_TYPE.SPRINT_CHANGED:
      return {
        type: change.type,
        before: {
          sprintId: change.before.sprintId,
          sprint: findOrNull(sprints, change.before.sprintId),
        },
        after: {
          sprintId: change.after.sprintId,
          sprint: findOrNull(sprints, change.after.sprintId),
        },
      }
    case TASK_EVENT_TYPE.LINK_ADDED:
      return {
        type: change.type,
        before: change.before,
        after: {
          linkType: change.after.linkType,
          group: change.after.group,
          task: findOrNull(tasks, change.after.taskId),
        },
      }
    case TASK_EVENT_TYPE.LINK_REMOVED:
      return {
        type: change.type,
        before: {
          linkType: change.before.linkType,
          group: change.before.group,
          task: findOrNull(tasks, change.before.taskId),
        },
        after: change.after,
      }
    default:
      return change
  }
}

export function toFeedItem(entry: FeedEntry, lookups: FeedLookups): TaskFeedItem {
  const { users } = lookups

  const createdAt = entry.createdAt.toISOString()

  if (entry.kind === TASK_FEED_ITEM_KIND.COMMENT) {
    return {
      kind: entry.kind,
      id: entry.id,
      createdAt,
      editedAt: entry.editedAt?.toISOString() ?? null,
      author: findOrNull(users, entry.authorId),
      body: entry.body,
    }
  }

  return {
    kind: entry.kind,
    id: entry.id,
    createdAt,
    actor: findOrNull(users, entry.actorId),
    ...resolveChange(entry.change, lookups),
  }
}
