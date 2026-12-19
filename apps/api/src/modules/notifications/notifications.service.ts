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
import { NOTIFICATION_BUS_EVENT } from '@shared/constants'
import { NotificationsRepository } from './notifications.repository'
import {
  decodeNotificationCursor,
  encodeNotificationCursor,
  groupByTarget,
  toCollapsedData,
  toNewData,
  toNotification,
  toRecipientKey,
  toUnreadTargets,
} from './notifications.utils'
import { NOTIFICATION_NOT_FOUND_MESSAGE } from './notifications.constants'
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
    return this.notificationsRepository.insert(notification)
  }

  async publish(inputs: readonly NewNotification[]): Promise<void> {
    if (inputs.length === 0) return

    const refs = await this.prisma.runTransaction(() => this.write(inputs))

    for (const ref of refs) {
      await this.eventEmitter.emitAsync(NOTIFICATION_BUS_EVENT.CREATED, ref)
    }
  }

  async list(
    userId: string,
    query: NotificationsQuery,
  ): Promise<NotificationsResponse> {
    const { cursor, unread } = query

    const before = cursor ? decodeNotificationCursor(cursor) : undefined

    const isUnreadOnly = unread === NOTIFICATION_UNREAD_FILTER

    const rows = await this.notificationsRepository.selectPage({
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

  async getUnreadCount(userId: string): Promise<UnreadCountResponse> {
    const count = await this.notificationsRepository.countUnread(userId)

    return { count }
  }

  async markRead(userId: string, id: string): Promise<void> {
    const isOwned = await this.notificationsRepository.existsOfUser(id, userId)

    if (!isOwned) throw new NotFoundException(NOTIFICATION_NOT_FOUND_MESSAGE)

    await this.notificationsRepository.updateReadAt(id, userId, new Date())
  }

  markAllRead(userId: string): Promise<void> {
    return this.notificationsRepository.updateReadAtOfUser(userId, new Date())
  }

  private async write(
    inputs: readonly NewNotification[],
  ): Promise<NotificationRef[]> {
    const { collapsed, remaining } = await this.collapse(groupByTarget(inputs))

    if (remaining.length === 0) return collapsed

    const rows = remaining.map((input) => ({ ...input, data: toNewData(input) }))

    const created = await this.notificationsRepository.insertManyAndReturn(rows)

    return [...collapsed, ...created]
  }

  private async collapse(
    groups: readonly (readonly NewNotification[])[],
  ): Promise<NotificationCollapseResult> {
    const inputs = groups.flat()

    const targets = toUnreadTargets(groups)

    if (targets.length === 0) return { collapsed: [], remaining: inputs }

    const unread = await this.notificationsRepository.selectUnreadOfTargets(targets)

    const rowByKey = new Map(unread.map((row) => [toRecipientKey(row), row]))

    const candidates = inputs.flatMap((input) => {
      const row = rowByKey.get(toRecipientKey(input))

      if (!row) return []

      return [{ input, row }]
    })

    if (candidates.length === 0) return { collapsed: [], remaining: inputs }

    const changes = new Map(
      candidates.map(({ input, row }) => [
        row.id,
        {
          id: row.id,
          actorId: input.actorId,
          data: toCollapsedData(input, row.data),
        },
      ]),
    )

    const collapsedIds = await this.notificationsRepository.updateUnreadCollapsed(
      [...changes.values()],
      new Date(),
    )

    const collapsed: NotificationRef[] = []

    const remaining: NewNotification[] = []

    for (const input of inputs) {
      const row = rowByKey.get(toRecipientKey(input))

      if (row && collapsedIds.has(row.id)) {
        collapsed.push({ id: row.id, userId: input.userId, type: input.type })
      } else {
        remaining.push(input)
      }
    }

    return { collapsed, remaining }
  }

  removeOfMember(userId: string, workspaceId: string): Promise<void> {
    return this.notificationsRepository.deleteOfMember(userId, workspaceId)
  }

  removeOfProjects(userId: string, projectIds: string[]): Promise<void> {
    return this.notificationsRepository.deleteOfProjects(userId, projectIds)
  }

  removeOfGuest(userId: string, projectId: string): Promise<void> {
    return this.notificationsRepository.deleteOfGuest(userId, projectId)
  }
}
