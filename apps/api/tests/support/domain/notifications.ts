import {
  notificationsResponseSchema,
  NOTIFICATION_TYPE,
  unreadCountResponseSchema,
} from '@atrium/shared'
import type { PrismaService } from '@common/prisma'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import type { Session } from '@tests/support/integration/types'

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

export async function listAs(api: ApiClient, session: Session, query = '') {
  const response = await api.as(session).get(API_ROUTES.notifications.root + query)

  return notificationsResponseSchema.parse(response.body)
}

export async function countFor(api: ApiClient, session: Session) {
  const response = await api.as(session).get(API_ROUTES.notifications.unreadCount)

  return unreadCountResponseSchema.parse(response.body).count
}
