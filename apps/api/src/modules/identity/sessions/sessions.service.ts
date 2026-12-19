import { randomUUID } from 'node:crypto'
import { Injectable, UnauthorizedException } from '@nestjs/common'
import { EventEmitter2 } from '@nestjs/event-emitter'
import { PrismaService } from '@common/prisma'
import { SESSION_BUS_EVENT } from '@shared/constants'
import { generateToken, hashToken } from '@shared/utils'
import { RefreshTokensRepository } from './refresh-tokens.repository'
import { isOutsideReuseWindow } from './sessions.utils'
import { REFRESH_TOKEN_TTL_MS, UNAUTHORIZED_MESSAGE } from './sessions.constants'
import type {
  RotatedSession,
  SessionEndedPayload,
  SessionToken,
} from './sessions.types'

@Injectable()
export class SessionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly refreshTokensRepository: RefreshTokensRepository,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  open(userId: string): Promise<SessionToken> {
    return this.issue(userId, randomUUID())
  }

  isOpen(userId: string, sessionId: string): Promise<boolean> {
    return this.refreshTokensRepository.hasUnexpired(userId, sessionId, new Date())
  }

  async rotate(refreshToken: string): Promise<RotatedSession> {
    const tokenHash = hashToken(refreshToken)

    const now = new Date()

    const rotation = await this.prisma.runTransaction(async () => {
      const storedToken = await this.refreshTokensRepository.findByHash(tokenHash)

      if (!storedToken || storedToken.expiresAt <= now) return

      const isRotated = await this.refreshTokensRepository.markRotated(
        tokenHash,
        now,
      )

      const isReplay = !isRotated

      const isStolen =
        isReplay && isOutsideReuseWindow(storedToken.rotatedAt ?? now, now)

      const { userId, sessionId } = storedToken

      if (isStolen) return { userId }

      const session = await this.issue(userId, sessionId)

      return { userId, session }
    })

    if (!rotation) throw new UnauthorizedException(UNAUTHORIZED_MESSAGE)

    const { userId, session } = rotation

    if (!session) {
      await this.refreshTokensRepository.deleteOfUser(userId)

      throw new UnauthorizedException(UNAUTHORIZED_MESSAGE)
    }

    return { userId, ...session }
  }

  async close(refreshToken: string): Promise<void> {
    const tokenHash = hashToken(refreshToken)

    const storedToken = await this.refreshTokensRepository.findByHash(tokenHash)

    if (!storedToken) return

    const { userId, sessionId } = storedToken

    await this.refreshTokensRepository.deleteOfSession(userId, sessionId)
  }

  closeOthers(userId: string, sessionId: string): Promise<void> {
    return this.refreshTokensRepository.deleteOfUserExceptSession(userId, sessionId)
  }

  closeAll(userId: string): Promise<void> {
    return this.refreshTokensRepository.deleteOfUser(userId)
  }

  deleteExpired(): Promise<number> {
    return this.refreshTokensRepository.deleteExpired(new Date())
  }

  async announceEnded(userId: string): Promise<void> {
    const event: SessionEndedPayload = { userId }

    await this.eventEmitter.emitAsync(SESSION_BUS_EVENT.ENDED, event)
  }

  private async issue(userId: string, sessionId: string): Promise<SessionToken> {
    const refreshToken = generateToken()

    await this.refreshTokensRepository.create({
      userId,
      sessionId,
      tokenHash: hashToken(refreshToken),
      expiresAt: new Date(Date.now() + REFRESH_TOKEN_TTL_MS),
    })

    return { sessionId, refreshToken }
  }
}
