import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common'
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
import { PasswordResetService } from '@modules/identity/password-reset'
import { SessionsService } from '@modules/identity/sessions'
import { ServerAdminsService, UsersService } from '@modules/identity/users'
import { AuditService } from '@modules/platform/audit'
import { PrismaService } from '@common/prisma'
import { toAdminUser } from './accounts.utils'
import {
  ADMIN_ACCOUNT_MISSING_MESSAGE,
  ADMIN_EMAIL_NOT_LISTED_MESSAGE,
  ADMIN_EMAIL_REQUIRED_MESSAGE,
  CANNOT_BAN_SELF_MESSAGE,
  CANNOT_BAN_SERVER_ADMIN_MESSAGE,
  CANNOT_RESET_ADMIN_LINK_MESSAGE,
  CONSOLE_AUDIT_DETAILS,
  USER_NOT_FOUND_MESSAGE,
} from './accounts.constants'

@Injectable()
export class AdminAccountsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly usersService: UsersService,
    private readonly serverAdminsService: ServerAdminsService,
    private readonly sessionsService: SessionsService,
    private readonly passwordResetService: PasswordResetService,
    private readonly auditService: AuditService,
  ) {}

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

    const target = await this.usersService.findSummaryById(id)

    if (!target) throw new NotFoundException(USER_NOT_FOUND_MESSAGE)

    if (this.serverAdminsService.isServerAdmin(target.email)) {
      throw new ForbiddenException({
        message: CANNOT_BAN_SERVER_ADMIN_MESSAGE,
        code: ERROR_CODE.CANNOT_BAN_SERVER_ADMIN,
      })
    }

    const user = await this.prisma.runTransaction(async () => {
      const banned = await this.usersService.ban(id, reason)

      if (!banned) return null

      await this.sessionsService.closeAll(id)

      await this.auditService.record({
        type: AUDIT_EVENT_TYPE.ACCOUNT_BANNED,
        actorId: adminId,
        targetId: id,
        reason,
      })

      return banned
    })

    if (!user) throw new NotFoundException(USER_NOT_FOUND_MESSAGE)

    await this.sessionsService.announceEnded(id)

    return { user: toAdminUser(user) }
  }

  async createResetLink(
    adminId: string,
    id: string,
  ): Promise<PasswordResetLinkResponse> {
    const target = await this.usersService.findSummaryById(id)

    if (!target) throw new NotFoundException(USER_NOT_FOUND_MESSAGE)

    if (this.serverAdminsService.isServerAdmin(target.email)) {
      throw new ForbiddenException({
        message: CANNOT_RESET_ADMIN_LINK_MESSAGE,
        code: ERROR_CODE.CANNOT_RESET_ADMIN_LINK,
      })
    }

    const link = await this.passwordResetService.createLink(adminId, id)

    if (!link) throw new NotFoundException(USER_NOT_FOUND_MESSAGE)

    return link
  }

  async createConsoleResetLink(
    email: string | undefined,
  ): Promise<PasswordResetLinkResponse> {
    if (!email) throw new Error(ADMIN_EMAIL_REQUIRED_MESSAGE)

    const adminEmail = email.trim().toLowerCase()

    if (!this.serverAdminsService.isServerAdmin(adminEmail)) {
      throw new Error(ADMIN_EMAIL_NOT_LISTED_MESSAGE)
    }

    const adminId = await this.usersService.findIdByEmail(adminEmail)

    if (!adminId) throw new Error(ADMIN_ACCOUNT_MISSING_MESSAGE)

    const link = await this.passwordResetService.createLink(
      adminId,
      adminId,
      CONSOLE_AUDIT_DETAILS,
    )

    if (!link) throw new Error(ADMIN_ACCOUNT_MISSING_MESSAGE)

    return link
  }

  async unbanUser(adminId: string, id: string): Promise<AdminUserResponse> {
    const user = await this.prisma.runTransaction(async () => {
      const unbanned = await this.usersService.unban(id)

      if (!unbanned) return null

      await this.auditService.record({
        type: AUDIT_EVENT_TYPE.ACCOUNT_UNBANNED,
        actorId: adminId,
        targetId: id,
      })

      return unbanned
    })

    if (!user) throw new NotFoundException(USER_NOT_FOUND_MESSAGE)

    return { user: toAdminUser(user) }
  }
}
