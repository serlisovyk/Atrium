import { Injectable, NotFoundException } from '@nestjs/common'
import {
  NOTIFICATION_UNREAD_FILTER,
  NOTIFICATIONS_PAGE_SIZE,
  type NotificationsQuery,
  type NotificationsResponse,
  type UnreadCountResponse,
} from '@atrium/shared'
import { NotificationsRepository } from './notifications.repository'
import {
  decodeNotificationCursor,
  encodeNotificationCursor,
  toNotification,
} from './notifications.utils'
import { NOTIFICATION_NOT_FOUND_MESSAGE } from './notifications.constants'
import type { NewNotification } from './notifications.types'

@Injectable()
export class NotificationsService {
  constructor(private readonly notificationsRepository: NotificationsRepository) {}

  create(notification: NewNotification): Promise<string> {
    return this.notificationsRepository.create(notification)
  }

  async list(
    userId: string,
    query: NotificationsQuery,
  ): Promise<NotificationsResponse> {
    const { cursor, unread } = query

    const before = cursor ? decodeNotificationCursor(cursor) : undefined

    const isUnreadOnly = unread === NOTIFICATION_UNREAD_FILTER

    const rows = await this.notificationsRepository.findPage({
      userId,
      isUnreadOnly,
      before,
      take: NOTIFICATIONS_PAGE_SIZE + 1,
    })

    const page = rows.slice(0, NOTIFICATIONS_PAGE_SIZE)

    const lastRow = page.at(-1)

    const hasMore = rows.length > NOTIFICATIONS_PAGE_SIZE

    const nextCursor = lastRow && hasMore ? encodeNotificationCursor(lastRow) : null

    return { items: page.map(toNotification), nextCursor }
  }

  async countUnread(userId: string): Promise<UnreadCountResponse> {
    const count = await this.notificationsRepository.countUnread(userId)

    return { count }
  }

  async markRead(userId: string, id: string): Promise<void> {
    const isOwned = await this.notificationsRepository.existsOfUser(id, userId)

    if (!isOwned) throw new NotFoundException(NOTIFICATION_NOT_FOUND_MESSAGE)

    await this.notificationsRepository.markRead(id, userId, new Date())
  }

  markAllRead(userId: string): Promise<void> {
    return this.notificationsRepository.markAllRead(userId, new Date())
  }

  deleteOfMember(userId: string, workspaceId: string): Promise<void> {
    return this.notificationsRepository.deleteOfMember(userId, workspaceId)
  }

  deleteOfProjects(userId: string, projectIds: string[]): Promise<void> {
    return this.notificationsRepository.deleteOfProjects(userId, projectIds)
  }

  deleteOfGuest(userId: string, projectId: string): Promise<void> {
    return this.notificationsRepository.deleteOfGuest(userId, projectId)
  }
}
