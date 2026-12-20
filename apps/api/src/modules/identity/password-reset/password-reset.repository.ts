import { Injectable } from '@nestjs/common'
import { PrismaService } from '@common/prisma'
import { toUsableLinkWhere } from './password-reset.utils'
import {
  RESET_LINK_SELECT,
  RESET_LINK_USER_SELECT,
} from './password-reset.constants'
import type { NewResetLink } from './password-reset.types'

@Injectable()
export class PasswordResetRepository {
  constructor(private readonly prisma: PrismaService) {}

  async deleteUnusedOfUser(userId: string): Promise<void> {
    await this.prisma.db.passwordResetLink.deleteMany({
      where: { userId, usedAt: null },
    })
  }

  async deleteExpiredOrUsed(now: Date): Promise<number> {
    const { count } = await this.prisma.db.passwordResetLink.deleteMany({
      where: { OR: [{ expiresAt: { lte: now } }, { usedAt: { not: null } }] },
    })

    return count
  }

  insert(data: NewResetLink) {
    return this.prisma.db.passwordResetLink.create({
      data,
      select: RESET_LINK_SELECT,
    })
  }

  selectUsable(tokenHash: string, now: Date) {
    return this.prisma.db.passwordResetLink.findFirst({
      where: toUsableLinkWhere(tokenHash, now),
      select: RESET_LINK_SELECT,
    })
  }

  selectUsableUserId(tokenHash: string, now: Date) {
    return this.prisma.db.passwordResetLink.findFirst({
      where: toUsableLinkWhere(tokenHash, now),
      select: RESET_LINK_USER_SELECT,
    })
  }

  async updateUsedAt(tokenHash: string, now: Date): Promise<boolean> {
    const { count } = await this.prisma.db.passwordResetLink.updateMany({
      where: toUsableLinkWhere(tokenHash, now),
      data: { usedAt: now },
    })

    return count > 0
  }
}
