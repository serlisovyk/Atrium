import { z } from 'zod'
import {
  NOTIFICATION_CURSOR_SEPARATOR,
  notificationSchema,
  type Notification,
  type NotificationCursor,
} from '@atrium/shared'
import type { TaskNotificationRow } from '@modules/tracker/tasks'
import type { Prisma } from '@common/prisma'
import {
  JOB_ID_SEPARATOR,
  NEW_NOTIFICATION_COUNT,
  TARGET_KEY_SEPARATOR,
} from './notifications.constants'
import type {
  NewNotification,
  NotificationPageQuery,
  NotificationPosition,
  NotificationRow,
} from './notifications.types'

const countSchema = z.object({ count: z.number().int().positive() })

export function toNotifyJobId(
  name: string,
  parts: readonly (string | number)[],
): string {
  return [name, ...parts].join(JOB_ID_SEPARATOR)
}

export function toCandidateIds(
  candidates: readonly (string | null)[],
  actorId: string,
): string[] {
  const ids = candidates.filter((id): id is string => id !== null && id !== actorId)

  return [...new Set(ids)]
}

export function toParticipantIds(target: TaskNotificationRow): (string | null)[] {
  return [target.assigneeId, target.creatorId]
}

export function readCount(data: unknown): number {
  const parsed = countSchema.safeParse(data)

  return parsed.success ? parsed.data.count : NEW_NOTIFICATION_COUNT
}

export function toNewData(input: NewNotification): Prisma.InputJsonObject {
  const data = input.data ?? {}

  if (!input.taskId) return data

  return { ...data, count: NEW_NOTIFICATION_COUNT }
}

export function toCollapsedData(
  input: NewNotification,
  previousData: unknown,
): Prisma.InputJsonObject {
  return { ...input.data, count: readCount(previousData) + 1 }
}

export function groupByTarget(
  inputs: readonly NewNotification[],
): NewNotification[][] {
  const groups = new Map<string, NewNotification[]>()

  for (const input of inputs) {
    const key = [input.type, input.taskId ?? ''].join(TARGET_KEY_SEPARATOR)

    const group = groups.get(key) ?? []

    group.push(input)
    groups.set(key, group)
  }

  return [...groups.values()]
}

export function encodeNotificationCursor(
  position: NotificationPosition,
): NotificationCursor {
  const { createdAt, id } = position

  return `${createdAt.toISOString()}${NOTIFICATION_CURSOR_SEPARATOR}${id}` as const
}

export function decodeNotificationCursor(
  cursor: NotificationCursor,
): NotificationPosition {
  const [createdAt = '', id = ''] = cursor.split(NOTIFICATION_CURSOR_SEPARATOR)

  return { createdAt: new Date(createdAt), id }
}

function toBeforeFilter(
  position: NotificationPosition,
): Prisma.NotificationWhereInput {
  const { createdAt, id } = position

  return {
    OR: [{ createdAt: { lt: createdAt } }, { createdAt, id: { lt: id } }],
  }
}

export function toPageWhere(
  query: NotificationPageQuery,
): Prisma.NotificationWhereInput {
  const { userId, isUnreadOnly, before } = query

  const filters: Prisma.NotificationWhereInput[] = [{ userId }]

  if (isUnreadOnly) filters.push({ readAt: null })

  if (before) filters.push(toBeforeFilter(before))

  return { AND: filters }
}

function toNotificationTask(task: NotificationRow['task']): Notification['task'] {
  if (!task) return null

  if (task.deletedAt) return null

  const { id, number, title, project } = task

  return { id, number, title, projectKey: project.key }
}

export function toNotification(row: NotificationRow): Notification {
  const { id, type, data, readAt, createdAt, actor, workspace, project } = row

  const readAtIso = readAt?.toISOString() ?? null

  return {
    id,
    type,
    createdAt: createdAt.toISOString(),
    readAt: readAtIso,
    actor,
    workspace,
    project,
    task: toNotificationTask(row.task),
    data: notificationSchema.shape.data.parse(data),
  }
}
