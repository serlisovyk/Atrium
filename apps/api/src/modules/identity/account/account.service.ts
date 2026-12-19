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
import { SessionsService, UNAUTHORIZED_MESSAGE } from '@modules/identity/sessions'
import { UsersService } from '@modules/identity/users'
import { AuditService } from '@modules/platform/audit'
import { PrismaService } from '@common/prisma'
import { WRONG_PASSWORD_MESSAGE } from './account.constants'

@Injectable()
export class AccountService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly usersService: UsersService,
    private readonly sessionsService: SessionsService,
    private readonly auditService: AuditService,
  ) {}

  async getAccount(userId: string): Promise<AccountResponse> {
    const user = await this.usersService.findPublicById(userId)

    if (!user) throw new UnauthorizedException(UNAUTHORIZED_MESSAGE)

    return { user }
  }

  async changeAccount(
    userId: string,
    changes: UpdateAccountRequest,
  ): Promise<AccountResponse> {
    const user = await this.usersService.change(userId, changes)

    if (!user) throw new UnauthorizedException(UNAUTHORIZED_MESSAGE)

    return { user }
  }

  async changePassword(
    userId: string,
    sessionId: string,
    request: ChangePasswordRequest,
  ): Promise<void> {
    const { currentPassword, newPassword } = request

    const currentHash = await this.usersService.findPasswordHash(userId)

    if (!currentHash) throw new UnauthorizedException(UNAUTHORIZED_MESSAGE)

    const isCurrentPasswordValid = await verify(currentHash, currentPassword)

    if (!isCurrentPasswordValid) {
      throw new BadRequestException({
        message: WRONG_PASSWORD_MESSAGE,
        details: { currentPassword: FIELD_ERROR_CODE.WRONG_PASSWORD },
      })
    }

    const passwordHash = await hash(newPassword)

    await this.prisma.runTransaction(async () => {
      await this.usersService.changePasswordHash(userId, passwordHash)

      await this.sessionsService.closeOthers(userId, sessionId)

      await this.auditService.record({
        type: AUDIT_EVENT_TYPE.PASSWORD_CHANGED,
        actorId: userId,
        targetId: userId,
      })
    })

    await this.sessionsService.announceEnded(userId)
  }

  async logOutAll(userId: string): Promise<void> {
    await this.prisma.runTransaction(async () => {
      await this.sessionsService.closeAll(userId)

      await this.auditService.record({
        type: AUDIT_EVENT_TYPE.LOGGED_OUT_EVERYWHERE,
        actorId: userId,
        targetId: userId,
      })
    })

    await this.sessionsService.announceEnded(userId)
  }
}
