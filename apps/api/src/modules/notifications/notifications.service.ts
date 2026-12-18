import { Injectable, NotFoundException } from '@nestjs/common'
import { EventEmitter2 } from '@nestjs/event-emitter'
import {
  NOTIFICATION_UNREAD_FILTER,
  NOTIFICATIONS_PAGE_SIZE,
  type NotificationsQuery,
  type NotificationsResponse,
  type UnreadCountResponse,
} from '@atrium/shared'
import { PrismaService } from '@common/prisma'
import { NotificationsRepository } from './notifications.repository'
import {
  decodeNotificationCursor,
  encodeNotificationCursor,
  groupByTarget,
  toCollapsedData,
  toNewData,
  toNotification,
} from './notifications.utils'
import {
  NOTIFICATION_BUS_EVENT,
  NOTIFICATION_NOT_FOUND_MESSAGE,
} from './notifications.constants'
import type {
  NewNotification,
  NotificationCollapseResult,
  NotificationRef,
} from './notifications.types'

@Injectable()
export class NotificationsService {
  constructor(
    private readonly notificationsRepository: NotificationsRepository,
    private readonly prisma: PrismaService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  create(notification: NewNotification): Promise<string> {
    return this.notificationsRepository.create(notification)
  }

  async publish(inputs: readonly NewNotification[]): Promise<void> {
    if (inputs.length === 0) return

    const refs = await this.prisma.runTransaction(() => this.write(inputs))

    for (const ref of refs) {
      this.eventEmitter.emit(NOTIFICATION_BUS_EVENT.CREATED, ref)
    }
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

  private async write(
    inputs: readonly NewNotification[],
  ): Promise<NotificationRef[]> {
    const refs: NotificationRef[] = []

    const fresh: NewNotification[] = []

    for (const group of groupByTarget(inputs)) {
      const { collapsed, remaining } = await this.collapse(group)

      refs.push(...collapsed)
      fresh.push(...remaining)
    }

    if (fresh.length === 0) return refs

    const rows = fresh.map((input) => ({ ...input, data: toNewData(input) }))

    const created = await this.notificationsRepository.createManyAndReturn(rows)

    return [...refs, ...created]
  }

  private async collapse(
    group: readonly NewNotification[],
  ): Promise<NotificationCollapseResult> {
    const [first] = group

    if (!first?.taskId) return { collapsed: [], remaining: [...group] }

    const unread = await this.notificationsRepository.findUnreadOfTask(
      first.type,
      first.taskId,
      group.map(({ userId }) => userId),
    )

    const byUser = new Map(unread.map((row) => [row.userId, row]))

    const createdAt = new Date()

    const collapsed: NotificationRef[] = []

    const remaining: NewNotification[] = []

    for (const input of group) {
      const row = byUser.get(input.userId)

      const isCollapsed =
        row !== undefined &&
        (await this.notificationsRepository.collapseInto(row.id, {
          actorId: input.actorId,
          data: toCollapsedData(input, row.data),
          createdAt,
        }))

      if (isCollapsed) {
        collapsed.push({ id: row.id, userId: input.userId, type: input.type })
      } else {
        remaining.push(input)
      }
    }

    return { collapsed, remaining }
  }

  deleteOfMember(userId: string, workspaceId: string): Promise<void> {
    return this.notificationsRepository.deleteOfMember(userId, workspaceId)
  }

  deleteOfProjects(userId: string, projectIds: string[]): Promise<void> {
    return this.notificationsRepository.deleteOfProjects(userId, projectIds)
  }

  deleteOfWorkspaces(workspaceIds: string[]): Promise<void> {
    return this.notificationsRepository.deleteOfWorkspaces(workspaceIds)
  }

  deleteOfGuest(userId: string, projectId: string): Promise<void> {
    return this.notificationsRepository.deleteOfGuest(userId, projectId)
  }
}
