import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common'
import {
  ERROR_CODE,
  type AdminUserResponse,
  type AdminUsersQuery,
  type AdminUsersResponse,
  type BanUserRequest,
  type PasswordResetLinkResponse,
} from '@atrium/shared'
import { PrismaService } from '@common/prisma'
import { PasswordResetService } from '@modules/password-reset'
import { SessionsService } from '@modules/sessions'
import { UsersService } from '@modules/users'
import { CANNOT_BAN_SELF_MESSAGE, USER_NOT_FOUND_MESSAGE } from './admin.constants'
import { toAdminUser } from './admin.utils'

@Injectable()
export class AdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly usersService: UsersService,
    private readonly sessionsService: SessionsService,
    private readonly passwordResetService: PasswordResetService,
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

      if (banned) await this.sessionsService.closeAll(id, transaction)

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

  async unbanUser(id: string): Promise<AdminUserResponse> {
    const user = await this.usersService.unban(id)

    if (!user) throw new NotFoundException(USER_NOT_FOUND_MESSAGE)

    return { user: toAdminUser(user) }
  }
}
