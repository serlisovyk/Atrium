import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common'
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
import { PrismaService } from '@common/prisma'
import { AuditService } from '@modules/audit'
import { PasswordResetService } from '@modules/password-reset'
import { SessionsService } from '@modules/sessions'
import { UsersService } from '@modules/users'
import { CANNOT_BAN_SELF_MESSAGE, USER_NOT_FOUND_MESSAGE } from './admin.constants'
import { toAdminUser, toAuditEvent } from './admin.utils'

@Injectable()
export class AdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly usersService: UsersService,
    private readonly sessionsService: SessionsService,
    private readonly passwordResetService: PasswordResetService,
    private readonly auditService: AuditService,
  ) {}

  async listUsers({
    searchTerm,
    page,
    pageSize,
  }: AdminUsersQuery): Promise<AdminUsersResponse> {
    const { rows, total } = await this.usersService.findPage(
      searchTerm,
      page,
      pageSize,
    )

    return { users: rows.map(toAdminUser), total, page, pageSize }
  }

  async listAudit({
    page,
    pageSize,
  }: AuditEventsQuery): Promise<AuditEventsResponse> {
    const { rows, total } = await this.auditService.findAccountPage(page, pageSize)

    const accountIds = [
      ...new Set(rows.flatMap(({ actorId, targetId }) => [actorId, targetId])),
    ]

    const summaries = await this.usersService.findSummariesByIds(accountIds)

    const accounts = new Map(summaries.map((account) => [account.id, account]))

    const events = rows.map((row) => toAuditEvent(row, accounts))

    return { events, total, page, pageSize }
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

    return { user: toAdminUser(user) }
  }

  async createResetLink(
    adminId: string,
    id: string,
  ): Promise<PasswordResetLinkResponse> {
    const link = await this.passwordResetService.createLink(adminId, id)

    if (!link) throw new NotFoundException(USER_NOT_FOUND_MESSAGE)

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
