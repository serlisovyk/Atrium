import type { App } from 'supertest/types'
import {
  notificationsResponseSchema,
  NOTIFICATION_TYPE,
  unreadCountResponseSchema,
} from '@atrium/shared'
import type { PrismaService } from '@common/prisma'
import { callAs } from '@tests/support/http/call-as'
import type { Session } from '@tests/support/integration/types'

export const NOTIFICATIONS_PATH = '/api/v1/notifications'

export const UNREAD_COUNT_PATH = `${NOTIFICATIONS_PATH}/unread-count`

export const READ_ALL_PATH = `${NOTIFICATIONS_PATH}/read-all`

export function readPath(id: string) {
  return `${NOTIFICATIONS_PATH}/${id}/read`
}

export interface NotificationSeed {
  userId: string
  createdAt?: Date
  readAt?: Date | null
  actorId?: string | null
  workspaceId?: string | null
  projectId?: string | null
  taskId?: string | null
}

export function seedNotification(prisma: PrismaService, seed: NotificationSeed) {
  return prisma.db.notification.create({
    data: { type: NOTIFICATION_TYPE.TASK_ASSIGNED, ...seed },
  })
}

export async function listAs(server: App, session: Session, query = '') {
  const response = await callAs(server, 'get', session, NOTIFICATIONS_PATH + query)

  return notificationsResponseSchema.parse(response.body)
}

export async function countFor(server: App, session: Session) {
  const response = await callAs(server, 'get', session, UNREAD_COUNT_PATH)

  return unreadCountResponseSchema.parse(response.body).count
}
