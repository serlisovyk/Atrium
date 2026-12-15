import { Injectable } from '@nestjs/common'
import { PrismaService, type Prisma } from '@common/prisma'
import { RESET_LINK_SELECT } from './password-reset.constants'
import type { NewResetLink } from './password-reset.types'

function toUsableLinkWhere(
  tokenHash: string,
  now: Date,
): Prisma.PasswordResetLinkWhereInput {
  return { tokenHash, usedAt: null, expiresAt: { gt: now } }
}

@Injectable()
export class PasswordResetLinksRepository {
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

  create(data: NewResetLink) {
    return this.prisma.db.passwordResetLink.create({
      data,
      select: RESET_LINK_SELECT,
    })
  }

  findUsable(tokenHash: string, now: Date) {
    return this.prisma.db.passwordResetLink.findFirst({
      where: toUsableLinkWhere(tokenHash, now),
      select: RESET_LINK_SELECT,
    })
  }

  findUsableUserId(tokenHash: string, now: Date) {
    return this.prisma.db.passwordResetLink.findFirst({
      where: toUsableLinkWhere(tokenHash, now),
      select: { userId: true },
    })
  }

  async markUsed(tokenHash: string, now: Date): Promise<boolean> {
    const { count } = await this.prisma.db.passwordResetLink.updateMany({
      where: toUsableLinkWhere(tokenHash, now),
      data: { usedAt: now },
    })

    return count > 0
  }
}
