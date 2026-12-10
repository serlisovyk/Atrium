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
import { RealtimeService } from '@modules/realtime'
import { FailureLimiter } from '@common/failure-limiter'
import { Prisma, PrismaService } from '@common/prisma'
import { generateToken, hashToken } from '@shared/utils'
import {
  RESET_LINK_NOT_FOUND_MESSAGE,
  RESET_LINK_SELECT,
} from './password-reset.constants'
import { toResetLinkExpiresAt } from './password-reset.utils'

@Injectable()
export class PasswordResetService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly usersService: UsersService,
    private readonly sessionsService: SessionsService,
    private readonly auditService: AuditService,
    private readonly failureLimiter: FailureLimiter,
    private readonly realtimeService: RealtimeService,
  ) {}

  async createLink(
    adminId: string,
    userId: string,
    details?: AuditDetails,
  ): Promise<PasswordResetLinkResponse | null> {
    const token = generateToken()

    const link = await this.prisma.$transaction(async (transaction) => {
      const user = await transaction.user.findUnique({
        where: { id: userId },
        select: { id: true },
      })

      if (!user) return null

      await transaction.passwordResetLink.deleteMany({
        where: { userId, usedAt: null },
      })

      const created = await transaction.passwordResetLink.create({
        data: {
          userId,
          tokenHash: hashToken(token),
          expiresAt: toResetLinkExpiresAt(new Date()),
        },
        select: RESET_LINK_SELECT,
      })

      await this.auditService.record(
        {
          type: AUDIT_EVENT_TYPE.RESET_LINK_CREATED,
          actorId: adminId,
          targetId: userId,
          details,
        },
        transaction,
      )

      return created
    })

    if (!link) return null

    return { token, expiresAt: link.expiresAt.toISOString() }
  }

  async getStatus(token: string): Promise<PasswordResetStatusResponse> {
    const link = await this.prisma.passwordResetLink.findFirst({
      where: this.usable(token),
      select: RESET_LINK_SELECT,
    })

    if (!link) throw new NotFoundException(RESET_LINK_NOT_FOUND_MESSAGE)

    return { expiresAt: link.expiresAt.toISOString() }
  }

  async resetPassword(token: string, password: string): Promise<void> {
    const passwordHash = await hash(password)

    const { email, userId } = await this.prisma.$transaction(async (transaction) => {
      const link = await transaction.passwordResetLink.findFirst({
        where: this.usable(token),
        select: { userId: true },
      })

      if (!link) throw new NotFoundException(RESET_LINK_NOT_FOUND_MESSAGE)

      const user = await this.usersService.findById(link.userId)

      if (!user) throw new NotFoundException(RESET_LINK_NOT_FOUND_MESSAGE)

      const { count } = await transaction.passwordResetLink.updateMany({
        where: this.usable(token),
        data: { usedAt: new Date() },
      })

      if (count === 0) throw new NotFoundException(RESET_LINK_NOT_FOUND_MESSAGE)

      await this.usersService.updatePasswordHash(
        link.userId,
        passwordHash,
        transaction,
      )

      await this.sessionsService.closeAll(link.userId, transaction)

      await this.auditService.record(
        {
          type: AUDIT_EVENT_TYPE.PASSWORD_RESET,
          actorId: link.userId,
          targetId: link.userId,
        },
        transaction,
      )

      return { email: user.email, userId: link.userId }
    })

    this.failureLimiter.clear(toLoginEmailKey(email))

    this.realtimeService.disconnectUser(userId)
  }

  private usable(token: string) {
    return {
      tokenHash: hashToken(token),
      usedAt: null,
      expiresAt: { gt: new Date() },
    } satisfies Prisma.PasswordResetLinkWhereInput
  }
}
