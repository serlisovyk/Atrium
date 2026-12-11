import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import {
  AUDIT_EVENT_TYPE,
  ERROR_CODE,
  type AdminUserResponse,
  type AdminUsersQuery,
  type AdminUsersResponse,
  type AuditEventsQuery,
  type AuditEventsResponse,
  type BanUserRequest,
  type PasswordResetLinkResponse,
} from '@atrium/shared'
import { AuditService } from '@modules/audit'
import { PasswordResetService } from '@modules/identity/password-reset'
import { SessionsService } from '@modules/identity/sessions'
import { UsersService } from '@modules/identity/users'
import { RealtimeService } from '@modules/realtime'
import { getEnv, type AppEnv } from '@common/config'
import { PrismaService } from '@common/prisma'
import { isServerAdminEmail } from '@shared/utils'
import { toAdminUser } from './admin.utils'
import {
  ADMIN_ACCOUNT_MISSING_MESSAGE,
  ADMIN_EMAIL_NOT_SET_MESSAGE,
  CANNOT_BAN_SELF_MESSAGE,
  CANNOT_RESET_ADMIN_LINK_MESSAGE,
  CONSOLE_AUDIT_DETAILS,
  USER_NOT_FOUND_MESSAGE,
} from './admin.constants'

@Injectable()
export class AdminService {
  private readonly adminEmail: string | null

  constructor(
    configService: ConfigService<AppEnv, true>,
    private readonly prisma: PrismaService,
    private readonly usersService: UsersService,
    private readonly sessionsService: SessionsService,
    private readonly passwordResetService: PasswordResetService,
    private readonly auditService: AuditService,
    private readonly realtimeService: RealtimeService,
  ) {
    this.adminEmail = getEnv(configService, 'auth.adminEmail')
  }

  async listUsers(query: AdminUsersQuery): Promise<AdminUsersResponse> {
    const { searchTerm, page, pageSize } = query

    const { rows, total } = await this.usersService.findPage(
      searchTerm,
      page,
      pageSize,
    )

    const users = rows.map(toAdminUser)

    return { users, total, page, pageSize }
  }

  listAudit(query: AuditEventsQuery): Promise<AuditEventsResponse> {
    return this.auditService.listAccountEvents(query)
  }

  async banUser(
    adminId: string,
    id: string,
    { reason }: BanUserRequest,
  ): Promise<AdminUserResponse> {
    if (id === adminId) {
      throw new BadRequestException({
        message: CANNOT_BAN_SELF_MESSAGE,
        code: ERROR_CODE.CANNOT_BAN_SELF,
      })
    }

    const user = await this.prisma.$transaction(async (transaction) => {
      const banned = await this.usersService.ban(id, reason, transaction)

      if (!banned) return null

      await this.sessionsService.closeAll(id, transaction)

      await this.auditService.record(
        {
          type: AUDIT_EVENT_TYPE.ACCOUNT_BANNED,
          actorId: adminId,
          targetId: id,
          reason,
        },
        transaction,
      )

      return banned
    })

    if (!user) throw new NotFoundException(USER_NOT_FOUND_MESSAGE)

    this.realtimeService.disconnectUser(id)

    return { user: toAdminUser(user) }
  }

  async createResetLink(
    adminId: string,
    id: string,
  ): Promise<PasswordResetLinkResponse> {
    const target = await this.usersService.findById(id)

    if (!target) throw new NotFoundException(USER_NOT_FOUND_MESSAGE)

    if (isServerAdminEmail(this.adminEmail, target.email)) {
      throw new ForbiddenException({
        message: CANNOT_RESET_ADMIN_LINK_MESSAGE,
        code: ERROR_CODE.CANNOT_RESET_ADMIN_LINK,
      })
    }

    const link = await this.passwordResetService.createLink(adminId, id)

    if (!link) throw new NotFoundException(USER_NOT_FOUND_MESSAGE)

    return link
  }

  async createConsoleResetLink(): Promise<PasswordResetLinkResponse> {
    if (!this.adminEmail) throw new Error(ADMIN_EMAIL_NOT_SET_MESSAGE)

    const admin = await this.usersService.findByEmail(this.adminEmail)

    if (!admin) throw new Error(ADMIN_ACCOUNT_MISSING_MESSAGE)

    const link = await this.passwordResetService.createLink(
      admin.id,
      admin.id,
      CONSOLE_AUDIT_DETAILS,
    )

    if (!link) throw new Error(ADMIN_ACCOUNT_MISSING_MESSAGE)

    return link
  }

  async unbanUser(adminId: string, id: string): Promise<AdminUserResponse> {
    const user = await this.prisma.$transaction(async (transaction) => {
      const unbanned = await this.usersService.unban(id, transaction)

      if (!unbanned) return null

      await this.auditService.record(
        {
          type: AUDIT_EVENT_TYPE.ACCOUNT_UNBANNED,
          actorId: adminId,
          targetId: id,
        },
        transaction,
      )

      return unbanned
    })

    if (!user) throw new NotFoundException(USER_NOT_FOUND_MESSAGE)

    return { user: toAdminUser(user) }
  }
}
