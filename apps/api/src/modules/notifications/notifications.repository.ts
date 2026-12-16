import { Injectable } from '@nestjs/common'
import type { NotificationType } from '@atrium/shared'
import { PrismaService } from '@common/prisma'
import { toPageWhere } from './notifications.utils'
import {
  NOTIFICATION_ORDER,
  NOTIFICATION_REF_SELECT,
  NOTIFICATION_SELECT,
  UNREAD_NOTIFICATION_SELECT,
} from './notifications.constants'
import type {
  NewNotification,
  NotificationCollapse,
  NotificationPageQuery,
  NotificationRef,
  NotificationRow,
  UnreadNotificationRow,
} from './notifications.types'

@Injectable()
export class NotificationsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(notification: NewNotification): Promise<string> {
    const { id } = await this.prisma.db.notification.create({
      data: notification,
      select: { id: true },
    })

    return id
  }

  createManyAndReturn(notifications: NewNotification[]): Promise<NotificationRef[]> {
    return this.prisma.db.notification.createManyAndReturn({
      data: notifications,
      select: NOTIFICATION_REF_SELECT,
    })
  }

  findUnreadOfTask(
    type: NotificationType,
    taskId: string,
    userIds: string[],
  ): Promise<UnreadNotificationRow[]> {
    return this.prisma.db.notification.findMany({
      where: { type, taskId, userId: { in: userIds }, readAt: null },
      select: UNREAD_NOTIFICATION_SELECT,
    })
  }

  async collapseInto(id: string, change: NotificationCollapse): Promise<boolean> {
    const { count } = await this.prisma.db.notification.updateMany({
      where: { id, readAt: null },
      data: change,
    })

    return count > 0
  }

  findPage(query: NotificationPageQuery): Promise<NotificationRow[]> {
    return this.prisma.db.notification.findMany({
      where: toPageWhere(query),
      orderBy: [...NOTIFICATION_ORDER],
      take: query.take,
      select: NOTIFICATION_SELECT,
    })
  }

  countUnread(userId: string): Promise<number> {
    return this.prisma.db.notification.count({ where: { userId, readAt: null } })
  }

  async existsOfUser(id: string, userId: string): Promise<boolean> {
    const count = await this.prisma.db.notification.count({
      where: { id, userId },
    })

    return count > 0
  }

  async markRead(id: string, userId: string, readAt: Date): Promise<void> {
    await this.prisma.db.notification.updateMany({
      where: { id, userId, readAt: null },
      data: { readAt },
    })
  }

  async markAllRead(userId: string, readAt: Date): Promise<void> {
    await this.prisma.db.notification.updateMany({
      where: { userId, readAt: null },
      data: { readAt },
    })
  }

  async deleteOfMember(userId: string, workspaceId: string): Promise<void> {
    await this.prisma.db.notification.deleteMany({ where: { userId, workspaceId } })
  }

  async deleteOfProjects(userId: string, projectIds: string[]): Promise<void> {
    await this.prisma.db.notification.deleteMany({
      where: { userId, projectId: { in: projectIds } },
    })
  }

  async deleteOfWorkspaces(workspaceIds: string[]): Promise<void> {
    await this.prisma.db.notification.deleteMany({
      where: { workspaceId: { in: workspaceIds } },
    })
  }

  async deleteOfGuest(userId: string, projectId: string): Promise<void> {
    await this.prisma.db.notification.deleteMany({ where: { userId, projectId } })
  }
}
