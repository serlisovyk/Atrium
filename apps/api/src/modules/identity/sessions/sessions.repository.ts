import { Injectable } from '@nestjs/common'
import { PrismaService } from '@common/prisma'
import { REFRESH_TOKEN_ROTATION_SELECT } from './sessions.constants'
import type { NewRefreshToken, RefreshTokenRotationRow } from './sessions.types'

@Injectable()
export class SessionsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async existsUnexpired(
    userId: string,
    sessionId: string,
    now: Date,
  ): Promise<boolean> {
    const count = await this.prisma.db.refreshToken.count({
      where: { userId, sessionId, expiresAt: { gt: now } },
    })

    return count > 0
  }

  selectByHash(tokenHash: string): Promise<RefreshTokenRotationRow | null> {
    return this.prisma.db.refreshToken.findUnique({
      where: { tokenHash },
      select: REFRESH_TOKEN_ROTATION_SELECT,
    })
  }

  async insert(data: NewRefreshToken): Promise<void> {
    await this.prisma.db.refreshToken.create({ data })
  }

  async updateRotatedAt(tokenHash: string, now: Date): Promise<boolean> {
    const { count } = await this.prisma.db.refreshToken.updateMany({
      where: { tokenHash, rotatedAt: null },
      data: { rotatedAt: now },
    })

    return count > 0
  }

  async deleteExpired(now: Date): Promise<number> {
    const { count } = await this.prisma.db.refreshToken.deleteMany({
      where: { expiresAt: { lte: now } },
    })

    return count
  }

  async deleteOfUser(userId: string): Promise<void> {
    await this.prisma.db.refreshToken.deleteMany({ where: { userId } })
  }

  async deleteOfSession(userId: string, sessionId: string): Promise<void> {
    await this.prisma.db.refreshToken.deleteMany({ where: { userId, sessionId } })
  }

  async deleteOfUserExceptSession(userId: string, sessionId: string): Promise<void> {
    await this.prisma.db.refreshToken.deleteMany({
      where: { userId, sessionId: { not: sessionId } },
    })
  }
}
