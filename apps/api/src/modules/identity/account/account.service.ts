import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common'
import { hash } from 'argon2'
import {
  AUDIT_EVENT_TYPE,
  FIELD_ERROR_CODE,
  FILE_PURPOSE,
  type AccountResponse,
  type ChangePasswordRequest,
  type UpdateAccountRequest,
} from '@atrium/shared'
import { SessionsService, UNAUTHORIZED_MESSAGE } from '@modules/identity/sessions'
import { PasswordsService, UsersService } from '@modules/identity/users'
import { AuditService } from '@modules/platform/audit'
import { FileAssignmentService } from '@modules/platform/files/assignment'
import { PrismaService } from '@common/prisma'
import { WRONG_PASSWORD_MESSAGE } from './account.constants'

@Injectable()
export class AccountService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly usersService: UsersService,
    private readonly passwordsService: PasswordsService,
    private readonly sessionsService: SessionsService,
    private readonly auditService: AuditService,
    private readonly fileAssignmentService: FileAssignmentService,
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

  async setAvatar(userId: string, fileId: string): Promise<AccountResponse> {
    await this.replaceAvatar(userId, fileId)

    return this.getAccount(userId)
  }

  removeAvatar(userId: string): Promise<void> {
    return this.replaceAvatar(userId, null)
  }

  async changePassword(
    userId: string,
    sessionId: string,
    request: ChangePasswordRequest,
  ): Promise<void> {
    const { currentPassword, newPassword } = request

    await this.assertPassword(userId, currentPassword)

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

  async assertPassword(userId: string, password: string): Promise<void> {
    const holder = await this.usersService.findPasswordHash(userId)

    if (!holder) throw new UnauthorizedException(UNAUTHORIZED_MESSAGE)

    const { passwordHash } = holder

    const isPasswordValid = await this.passwordsService.matches(
      passwordHash,
      password,
    )

    if (isPasswordValid) return

    throw new BadRequestException({
      message: WRONG_PASSWORD_MESSAGE,
      details: { currentPassword: FIELD_ERROR_CODE.WRONG_PASSWORD },
    })
  }

  private async replaceAvatar(userId: string, fileId: string | null): Promise<void> {
    const replacedId = await this.prisma.runTransaction(async () => {
      const user = await this.usersService.reserveAvatar(userId)

      if (!user) throw new UnauthorizedException(UNAUTHORIZED_MESSAGE)

      if (fileId) {
        await this.fileAssignmentService.assertTakeable({
          id: fileId,
          uploadedById: userId,
          purpose: FILE_PURPOSE.AVATAR,
        })
      }

      const { avatarFileId } = user

      if (avatarFileId === fileId) return null

      await this.usersService.changeAvatar(userId, fileId)

      if (avatarFileId) await this.fileAssignmentService.release(avatarFileId)

      return avatarFileId
    })

    if (replacedId) this.fileAssignmentService.queueRemoval(replacedId)
  }
}
