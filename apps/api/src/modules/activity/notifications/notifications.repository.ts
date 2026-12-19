import { Injectable } from '@nestjs/common'
import { PrismaService } from '@common/prisma'
import { collapseUnreadNotifications } from './notifications.sql'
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
  NotificationIdRow,
  NotificationPageQuery,
  NotificationRef,
  NotificationRow,
  UnreadNotificationRow,
  UnreadTarget,
} from './notifications.types'

@Injectable()
export class NotificationsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async insert(notification: NewNotification): Promise<string> {
    const { id } = await this.prisma.db.notification.create({
      data: notification,
      select: { id: true },
    })

    return id
  }

  insertManyAndReturn(notifications: NewNotification[]): Promise<NotificationRef[]> {
    return this.prisma.db.notification.createManyAndReturn({
      data: notifications,
      select: NOTIFICATION_REF_SELECT,
    })
  }

  selectUnreadOfTargets(
    targets: readonly UnreadTarget[],
  ): Promise<UnreadNotificationRow[]> {
    return this.prisma.db.notification.findMany({
      where: {
        readAt: null,
        OR: targets.map(({ type, taskId, userIds }) => ({
          type,
          taskId,
          userId: { in: userIds },
        })),
      },
      select: UNREAD_NOTIFICATION_SELECT,
    })
  }

  async updateUnreadCollapsed(
    changes: readonly NotificationCollapse[],
    createdAt: Date,
  ): Promise<Set<string>> {
    const rows = await this.prisma.db.$queryRaw<NotificationIdRow[]>(
      collapseUnreadNotifications(changes, createdAt),
    )

    return new Set(rows.map(({ id }) => id))
  }

  selectPage(query: NotificationPageQuery): Promise<NotificationRow[]> {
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

  async updateReadAt(id: string, userId: string, readAt: Date): Promise<void> {
    await this.prisma.db.notification.updateMany({
      where: { id, userId, readAt: null },
      data: { readAt },
    })
  }

  async updateReadAtOfUser(userId: string, readAt: Date): Promise<void> {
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

  async deleteOfGuest(userId: string, projectId: string): Promise<void> {
    await this.prisma.db.notification.deleteMany({ where: { userId, projectId } })
  }
}
