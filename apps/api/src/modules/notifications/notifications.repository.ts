import { Injectable } from '@nestjs/common'
import { PrismaService } from '@common/prisma'
import { toPageWhere } from './notifications.utils'
import { NOTIFICATION_ORDER, NOTIFICATION_SELECT } from './notifications.constants'
import type {
  NewNotification,
  NotificationPageQuery,
  NotificationRow,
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

  async deleteOfGuest(userId: string, projectId: string): Promise<void> {
    await this.prisma.db.notification.deleteMany({ where: { userId, projectId } })
  }
}
