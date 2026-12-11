import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common'
import { hash, verify } from 'argon2'
import {
  AUDIT_EVENT_TYPE,
  FIELD_ERROR_CODE,
  type AccountResponse,
  type ChangePasswordRequest,
  type UpdateAccountRequest,
} from '@atrium/shared'
import { AuditService } from '@modules/audit'
import { SessionsService } from '@modules/identity/sessions'
import { UsersService } from '@modules/identity/users'
import { RealtimeService } from '@modules/realtime'
import { PrismaService } from '@common/prisma'
import { UNAUTHORIZED_MESSAGE } from '@shared/constants'
import { WRONG_PASSWORD_MESSAGE } from './account.constants'

@Injectable()
export class AccountService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly usersService: UsersService,
    private readonly sessionsService: SessionsService,
    private readonly auditService: AuditService,
    private readonly realtimeService: RealtimeService,
  ) {}

  async getAccount(userId: string): Promise<AccountResponse> {
    const user = await this.usersService.findPublicById(userId)

    if (!user) throw new UnauthorizedException(UNAUTHORIZED_MESSAGE)

    return { user }
  }

  async updateAccount(
    userId: string,
    changes: UpdateAccountRequest,
  ): Promise<AccountResponse> {
    const user = await this.usersService.update(userId, changes)

    if (!user) throw new UnauthorizedException(UNAUTHORIZED_MESSAGE)

    return { user }
  }

  async changePassword(
    userId: string,
    sessionId: string,
    request: ChangePasswordRequest,
  ): Promise<void> {
    const { currentPassword, newPassword } = request

    const user = await this.usersService.findById(userId)

    if (!user) throw new UnauthorizedException(UNAUTHORIZED_MESSAGE)

    const isCurrentPasswordValid = await verify(user.passwordHash, currentPassword)

    if (!isCurrentPasswordValid) {
      throw new BadRequestException({
        message: WRONG_PASSWORD_MESSAGE,
        details: { currentPassword: FIELD_ERROR_CODE.WRONG_PASSWORD },
      })
    }

    const passwordHash = await hash(newPassword)

    await this.prisma.$transaction(async (transaction) => {
      await this.usersService.updatePasswordHash(userId, passwordHash, transaction)

      await this.sessionsService.closeOthers(userId, sessionId, transaction)

      await this.auditService.record(
        {
          type: AUDIT_EVENT_TYPE.PASSWORD_CHANGED,
          actorId: userId,
          targetId: userId,
        },
        transaction,
      )
    })

    this.realtimeService.disconnectUser(userId)
  }

  async logOutAll(userId: string): Promise<void> {
    await this.prisma.$transaction(async (transaction) => {
      await this.sessionsService.closeAll(userId, transaction)

      await this.auditService.record(
        {
          type: AUDIT_EVENT_TYPE.LOGGED_OUT_EVERYWHERE,
          actorId: userId,
          targetId: userId,
        },
        transaction,
      )
    })

    this.realtimeService.disconnectUser(userId)
  }
}
