import { Injectable } from '@nestjs/common'
import type { AdminUsersQuery, AdminUsersResponse } from '@atrium/shared'
import { UsersService } from '@modules/users'
import { toAdminUser } from './admin.utils'

@Injectable()
export class AdminService {
  constructor(private readonly usersService: UsersService) {}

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
}
