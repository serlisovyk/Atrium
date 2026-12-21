import { Injectable } from '@nestjs/common'
import type { NotificationType } from '@atrium/shared'
import { PrismaService } from '@common/prisma'
import {
  DISABLED_PREFERENCE_SELECT,
  DISABLED_PREFERENCE_USER_SELECT,
} from './notification-preferences.constants'
import type {
  DisabledPreferenceRow,
  DisabledPreferenceUserRow,
} from './notification-preferences.types'

@Injectable()
export class NotificationPreferencesRepository {
  constructor(private readonly prisma: PrismaService) {}

  selectDisabledOfUser(userId: string): Promise<DisabledPreferenceRow[]> {
    return this.prisma.db.notificationPreference.findMany({
      where: { userId },
      select: DISABLED_PREFERENCE_SELECT,
    })
  }

  selectDisabledOfUsers(
    type: NotificationType,
    userIds: readonly string[],
  ): Promise<DisabledPreferenceUserRow[]> {
    return this.prisma.db.notificationPreference.findMany({
      where: { type, userId: { in: [...userIds] } },
      select: DISABLED_PREFERENCE_USER_SELECT,
    })
  }

  async deleteOfUser(userId: string): Promise<void> {
    await this.prisma.db.notificationPreference.deleteMany({ where: { userId } })
  }

  async insertMany(
    userId: string,
    types: readonly NotificationType[],
  ): Promise<void> {
    await this.prisma.db.notificationPreference.createMany({
      data: types.map((type) => ({ userId, type })),
      skipDuplicates: true,
    })
  }
}
