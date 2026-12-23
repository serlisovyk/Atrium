import { randomUUID } from 'node:crypto'
import { Injectable, UnauthorizedException } from '@nestjs/common'
import { EventEmitter2 } from '@nestjs/event-emitter'
import { emitBusEvent } from '@common/events'
import { PrismaService } from '@common/prisma'
import { SESSION_BUS_EVENT } from '@shared/constants'
import { generateToken, hashToken } from '@shared/utils'
import { SessionsRepository } from './sessions.repository'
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
    private readonly sessionsRepository: SessionsRepository,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  open(userId: string): Promise<SessionToken> {
    return this.issue(userId, randomUUID())
  }

  isOpen(userId: string, sessionId: string): Promise<boolean> {
    return this.sessionsRepository.existsUnexpired(userId, sessionId, new Date())
  }

  async rotate(refreshToken: string): Promise<RotatedSession> {
    const tokenHash = hashToken(refreshToken)

    const now = new Date()

    const rotation = await this.prisma.runTransaction(async () => {
      const storedToken = await this.sessionsRepository.selectByHash(tokenHash)

      if (!storedToken || storedToken.expiresAt <= now) return

      const isRotated = await this.sessionsRepository.updateRotatedAt(tokenHash, now)

      const isReplay = !isRotated

      if (isReplay) {
        const remaining = await this.sessionsRepository.selectByHash(tokenHash)

        if (!remaining) return
      }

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
      await this.sessionsRepository.deleteOfUser(userId)

      throw new UnauthorizedException(UNAUTHORIZED_MESSAGE)
    }

    return { userId, ...session }
  }

  async close(refreshToken: string): Promise<void> {
    const tokenHash = hashToken(refreshToken)

    const storedToken = await this.sessionsRepository.selectByHash(tokenHash)

    if (!storedToken) return

    const { userId, sessionId } = storedToken

    await this.sessionsRepository.deleteOfSession(userId, sessionId)
  }

  closeOthers(userId: string, sessionId: string): Promise<void> {
    return this.sessionsRepository.deleteOfUserExceptSession(userId, sessionId)
  }

  closeAll(userId: string): Promise<void> {
    return this.sessionsRepository.deleteOfUser(userId)
  }

  removeExpired(): Promise<number> {
    return this.sessionsRepository.deleteExpired(new Date())
  }

  async announceEnded(userId: string): Promise<void> {
    const event: SessionEndedPayload = { userId }

    await emitBusEvent(this.eventEmitter, SESSION_BUS_EVENT.ENDED, event)
  }

  private async issue(userId: string, sessionId: string): Promise<SessionToken> {
    const refreshToken = generateToken()

    await this.sessionsRepository.insert({
      userId,
      sessionId,
      tokenHash: hashToken(refreshToken),
      expiresAt: new Date(Date.now() + REFRESH_TOKEN_TTL_MS),
    })

    return { sessionId, refreshToken }
  }
}
