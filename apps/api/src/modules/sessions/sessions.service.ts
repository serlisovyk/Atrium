import { randomUUID } from 'node:crypto'
import { Injectable, UnauthorizedException } from '@nestjs/common'
import { Prisma, PrismaService } from '@common/prisma'
import { UNAUTHORIZED_MESSAGE } from '@shared/constants'
import { REFRESH_TOKEN_TTL_MS } from './sessions.constants'
import type { RotatedSession } from './sessions.types'
import {
  generateRefreshToken,
  hashRefreshToken,
  isOutsideReuseWindow,
} from './sessions.utils'

@Injectable()
export class SessionsService {
  constructor(private readonly prisma: PrismaService) {}

  open(userId: string): Promise<string> {
    return this.issue(this.prisma, userId, randomUUID())
  }

  async rotate(refreshToken: string): Promise<RotatedSession> {
    const tokenHash = hashRefreshToken(refreshToken)

    const now = new Date()

    const rotation = await this.prisma.$transaction(async (transaction) => {
      const storedToken = await transaction.refreshToken.findUnique({
        where: { tokenHash },
      })

      if (!storedToken || storedToken.expiresAt <= now) return

      const { count } = await transaction.refreshToken.updateMany({
        where: { tokenHash, rotatedAt: null },
        data: { rotatedAt: now },
      })

      const isReplay = count === 0

      const isStolen =
        isReplay && isOutsideReuseWindow(storedToken.rotatedAt ?? now, now)

      const { userId, sessionId } = storedToken

      if (isStolen) return { userId }

      const successor = await this.issue(transaction, userId, sessionId)

      return { userId, refreshToken: successor }
    })

    if (!rotation) throw new UnauthorizedException(UNAUTHORIZED_MESSAGE)

    const { userId } = rotation

    if (!rotation.refreshToken) {
      await this.prisma.refreshToken.deleteMany({ where: { userId } })

      throw new UnauthorizedException(UNAUTHORIZED_MESSAGE)
    }

    return { userId, refreshToken: rotation.refreshToken }
  }

  async close(refreshToken: string): Promise<void> {
    const tokenHash = hashRefreshToken(refreshToken)

    const storedToken = await this.prisma.refreshToken.findUnique({
      where: { tokenHash },
    })

    if (!storedToken) return

    const { userId, sessionId } = storedToken

    await this.prisma.refreshToken.deleteMany({ where: { userId, sessionId } })
  }

  private async issue(
    client: Pick<Prisma.TransactionClient, 'refreshToken'>,
    userId: string,
    sessionId: string,
  ): Promise<string> {
    const refreshToken = generateRefreshToken()

    await client.refreshToken.create({
      data: {
        userId,
        sessionId,
        tokenHash: hashRefreshToken(refreshToken),
        expiresAt: new Date(Date.now() + REFRESH_TOKEN_TTL_MS),
      },
    })

    return refreshToken
  }
}
