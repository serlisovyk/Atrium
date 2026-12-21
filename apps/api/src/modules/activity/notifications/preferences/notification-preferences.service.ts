import { Injectable } from '@nestjs/common'
import type {
  NotificationPreferencesResponse,
  NotificationType,
  UpdateNotificationPreferencesRequest,
} from '@atrium/shared'
import { PrismaService } from '@common/prisma'
import { NotificationPreferencesRepository } from './notification-preferences.repository'
import { toDisabledTypes, toPreferences } from './notification-preferences.utils'

@Injectable()
export class NotificationPreferencesService {
  constructor(
    private readonly notificationPreferencesRepository: NotificationPreferencesRepository,
    private readonly prisma: PrismaService,
  ) {}

  async list(userId: string): Promise<NotificationPreferencesResponse> {
    const rows =
      await this.notificationPreferencesRepository.selectDisabledOfUser(userId)

    return { items: toPreferences(rows.map(({ type }) => type)) }
  }

  async replace(
    userId: string,
    { items }: UpdateNotificationPreferencesRequest,
  ): Promise<NotificationPreferencesResponse> {
    await this.prisma.runTransaction(async () => {
      await this.notificationPreferencesRepository.deleteOfUser(userId)
      await this.notificationPreferencesRepository.insertMany(
        userId,
        toDisabledTypes(items),
      )
    })

    return this.list(userId)
  }

  async findEnabledUserIds(
    type: NotificationType,
    userIds: readonly string[],
  ): Promise<string[]> {
    if (userIds.length === 0) return []

    const rows = await this.notificationPreferencesRepository.selectDisabledOfUsers(
      type,
      userIds,
    )

    const disabledIds = new Set(rows.map(({ userId }) => userId))

    return userIds.filter((id) => !disabledIds.has(id))
  }
}
