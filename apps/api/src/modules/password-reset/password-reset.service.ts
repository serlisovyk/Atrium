import { Injectable, NotFoundException } from '@nestjs/common'
import { hash } from 'argon2'
import type {
  PasswordResetLinkResponse,
  PasswordResetStatusResponse,
} from '@atrium/shared'
import { Prisma, PrismaService } from '@common/prisma'
import { SessionsService } from '@modules/sessions'
import { UsersService } from '@modules/users'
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
  ) {}

  async createLink(userId: string): Promise<PasswordResetLinkResponse | null> {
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

      return transaction.passwordResetLink.create({
        data: {
          userId,
          tokenHash: hashToken(token),
          expiresAt: toResetLinkExpiresAt(new Date()),
        },
        select: RESET_LINK_SELECT,
      })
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

    await this.prisma.$transaction(async (transaction) => {
      const link = await transaction.passwordResetLink.findFirst({
        where: this.usable(token),
        select: { userId: true },
      })

      if (!link) throw new NotFoundException(RESET_LINK_NOT_FOUND_MESSAGE)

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
    })
  }

  private usable(token: string) {
    return {
      tokenHash: hashToken(token),
      usedAt: null,
      expiresAt: { gt: new Date() },
    } satisfies Prisma.PasswordResetLinkWhereInput
  }
}
