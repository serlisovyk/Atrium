import { randomUUID } from 'node:crypto'
import { Injectable, UnauthorizedException } from '@nestjs/common'
import { Prisma, PrismaService } from '@common/prisma'
import { UNAUTHORIZED_MESSAGE } from '@shared/constants'
import { REFRESH_TOKEN_TTL_MS } from './sessions.constants'
import type { RotatedSession, SessionToken } from './sessions.types'
import {
  generateRefreshToken,
  hashRefreshToken,
  isOutsideReuseWindow,
} from './sessions.utils'

@Injectable()
export class SessionsService {
  constructor(private readonly prisma: PrismaService) {}

  open(userId: string): Promise<SessionToken> {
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

      const session = await this.issue(transaction, userId, sessionId)

      return { userId, session }
    })

    if (!rotation) throw new UnauthorizedException(UNAUTHORIZED_MESSAGE)

    const { userId, session } = rotation

    if (!session) {
      await this.prisma.refreshToken.deleteMany({ where: { userId } })

      throw new UnauthorizedException(UNAUTHORIZED_MESSAGE)
    }

    return { userId, ...session }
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

  async closeOthers(
    userId: string,
    sessionId: string,
    client: Pick<Prisma.TransactionClient, 'refreshToken'> = this.prisma,
  ): Promise<void> {
    await client.refreshToken.deleteMany({
      where: { userId, sessionId: { not: sessionId } },
    })
  }

  async closeAll(
    userId: string,
    client: Pick<Prisma.TransactionClient, 'refreshToken'> = this.prisma,
  ): Promise<void> {
    await client.refreshToken.deleteMany({ where: { userId } })
  }

  private async issue(
    client: Pick<Prisma.TransactionClient, 'refreshToken'>,
    userId: string,
    sessionId: string,
  ): Promise<SessionToken> {
    const refreshToken = generateRefreshToken()

    await client.refreshToken.create({
      data: {
        userId,
        sessionId,
        tokenHash: hashRefreshToken(refreshToken),
        expiresAt: new Date(Date.now() + REFRESH_TOKEN_TTL_MS),
      },
    })

    return { sessionId, refreshToken }
  }
}
