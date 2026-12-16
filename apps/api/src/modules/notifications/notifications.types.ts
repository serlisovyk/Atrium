import type { NotificationType } from '@atrium/shared'
import type { Prisma, SelectQuery } from '@common/prisma'
import type { NOTIFICATION_SELECT } from './notifications.constants'

export type NotificationRow = Prisma.NotificationGetPayload<
  SelectQuery<typeof NOTIFICATION_SELECT>
>

export interface NotificationPosition {
  createdAt: Date
  id: string
}

export interface NotificationPageQuery {
  userId: string
  isUnreadOnly: boolean
  before: NotificationPosition | undefined
  take: number
}

interface NewNotificationBase {
  userId: string
  type: NotificationType
  actorId?: string
  data?: Prisma.InputJsonObject
}

export interface WorkspaceNotification extends NewNotificationBase {
  workspaceId?: string
  projectId?: undefined
  taskId?: undefined
}

export interface ProjectNotification extends NewNotificationBase {
  workspaceId: string
  projectId: string
  taskId?: undefined
}

export interface TaskNotification extends NewNotificationBase {
  workspaceId: string
  projectId: string
  taskId: string
}

export type NewNotification =
  WorkspaceNotification | ProjectNotification | TaskNotification
