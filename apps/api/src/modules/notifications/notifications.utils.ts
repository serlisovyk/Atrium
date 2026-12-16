import {
  NOTIFICATION_CURSOR_SEPARATOR,
  notificationSchema,
  type Notification,
  type NotificationCursor,
} from '@atrium/shared'
import type { Prisma } from '@common/prisma'
import type {
  NotificationPageQuery,
  NotificationPosition,
  NotificationRow,
} from './notifications.types'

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
