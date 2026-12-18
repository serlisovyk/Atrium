import { Injectable, NotFoundException } from '@nestjs/common'
import { hash } from 'argon2'
import {
  AUDIT_EVENT_TYPE,
  type AuditDetails,
  type PasswordResetLinkResponse,
  type PasswordResetStatusResponse,
} from '@atrium/shared'
import { AuditService } from '@modules/audit'
import { toLoginEmailKey } from '@modules/identity/auth'
import { SessionsService } from '@modules/identity/sessions'
import { UsersService } from '@modules/identity/users'
import { FailureLimiter } from '@common/failure-limiter'
import { PrismaService } from '@common/prisma'
import { generateToken, hashToken } from '@shared/utils'
import { PasswordResetLinksRepository } from './password-reset-links.repository'
import { toResetLinkExpiresAt } from './password-reset.utils'
import { RESET_LINK_NOT_FOUND_MESSAGE } from './password-reset.constants'

@Injectable()
export class PasswordResetService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly passwordResetLinksRepository: PasswordResetLinksRepository,
    private readonly usersService: UsersService,
    private readonly sessionsService: SessionsService,
    private readonly auditService: AuditService,
    private readonly failureLimiter: FailureLimiter,
  ) {}

  deleteExpired(): Promise<number> {
    return this.passwordResetLinksRepository.deleteExpiredOrUsed(new Date())
  }

  async createLink(
    adminId: string,
    userId: string,
    details?: AuditDetails,
  ): Promise<PasswordResetLinkResponse | null> {
    const token = generateToken()

    const link = await this.prisma.runTransaction(async () => {
      const isKnown = await this.usersService.exists(userId)

      if (!isKnown) return null

      await this.passwordResetLinksRepository.deleteUnusedOfUser(userId)

      const created = await this.passwordResetLinksRepository.create({
        userId,
        tokenHash: hashToken(token),
        expiresAt: toResetLinkExpiresAt(new Date()),
      })

      await this.auditService.record({
        type: AUDIT_EVENT_TYPE.RESET_LINK_CREATED,
        actorId: adminId,
        targetId: userId,
        details,
      })

      return created
    })

    if (!link) return null

    return { token, expiresAt: link.expiresAt.toISOString() }
  }

  async getStatus(token: string): Promise<PasswordResetStatusResponse> {
    const link = await this.passwordResetLinksRepository.findUsable(
      hashToken(token),
      new Date(),
    )

    if (!link) throw new NotFoundException(RESET_LINK_NOT_FOUND_MESSAGE)

    return { expiresAt: link.expiresAt.toISOString() }
  }

  async resetPassword(token: string, password: string): Promise<void> {
    const passwordHash = await hash(password)

    const { email, userId } = await this.prisma.runTransaction(async () => {
      const link = await this.passwordResetLinksRepository.findUsableUserId(
        hashToken(token),
        new Date(),
      )

      if (!link) throw new NotFoundException(RESET_LINK_NOT_FOUND_MESSAGE)

      const user = await this.usersService.findSummaryById(link.userId)

      if (!user) throw new NotFoundException(RESET_LINK_NOT_FOUND_MESSAGE)

      const isUsed = await this.passwordResetLinksRepository.markUsed(
        hashToken(token),
        new Date(),
      )

      if (!isUsed) throw new NotFoundException(RESET_LINK_NOT_FOUND_MESSAGE)

      await this.usersService.updatePasswordHash(link.userId, passwordHash)

      await this.sessionsService.closeAll(link.userId)

      await this.auditService.record({
        type: AUDIT_EVENT_TYPE.PASSWORD_RESET,
        actorId: link.userId,
        targetId: link.userId,
      })

      return { email: user.email, userId: link.userId }
    })

    await this.failureLimiter.clear(toLoginEmailKey(email))

    await this.sessionsService.announceEnded(userId)
  }
}
