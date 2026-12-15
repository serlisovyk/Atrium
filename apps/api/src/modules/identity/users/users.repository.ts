import { Injectable } from '@nestjs/common'
import type { Language, User } from '@atrium/shared'
import { PrismaService } from '@common/prisma'
import { toSearchFilter } from './users.utils'
import {
  ADMIN_USER_SELECT,
  PUBLIC_USER_SELECT,
  USER_ID_SELECT,
  USER_SUMMARY_SELECT,
} from './users.constants'
import type {
  AdminUserPage,
  AdminUserRow,
  NewUser,
  UserBanChanges,
  UserChanges,
  UserSummaryRow,
} from './users.types'

@Injectable()
export class UsersRepository {
  constructor(private readonly prisma: PrismaService) {}

  create(data: NewUser): Promise<User> {
    return this.prisma.db.user.create({ data, select: PUBLIC_USER_SELECT })
  }

  findByEmail(email: string) {
    return this.prisma.db.user.findUnique({ where: { email } })
  }

  findById(id: string) {
    return this.prisma.db.user.findUnique({ where: { id } })
  }

  async exists(id: string): Promise<boolean> {
    const user = await this.prisma.db.user.findUnique({
      where: { id },
      select: USER_ID_SELECT,
    })

    return user !== null
  }

  async findLanguage(id: string): Promise<Language | null> {
    const user = await this.prisma.db.user.findUnique({
      where: { id },
      select: { language: true },
    })

    return user?.language ?? null
  }

  async findLastWorkspaceId(id: string): Promise<string | null> {
    const user = await this.prisma.db.user.findUnique({
      where: { id },
      select: { lastWorkspaceId: true },
    })

    return user?.lastWorkspaceId ?? null
  }

  findPublicOfActiveUser(id: string): Promise<User | null> {
    return this.prisma.db.user.findUnique({
      where: { id, bannedAt: null },
      select: PUBLIC_USER_SELECT,
    })
  }

  async findPage(
    searchTerm: string | undefined,
    page: number,
    pageSize: number,
  ): Promise<AdminUserPage> {
    const where = toSearchFilter(searchTerm)

    const [rows, total] = await Promise.all([
      this.prisma.db.user.findMany({
        where,
        select: ADMIN_USER_SELECT,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.db.user.count({ where }),
    ])

    return { rows, total }
  }

  async findIdsBySearchTerm(searchTerm: string): Promise<string[]> {
    const rows = await this.prisma.db.user.findMany({
      where: toSearchFilter(searchTerm),
      select: USER_ID_SELECT,
    })

    return rows.map(({ id }) => id)
  }

  findSummariesByIds(ids: string[]): Promise<UserSummaryRow[]> {
    return this.prisma.db.user.findMany({
      where: { id: { in: ids } },
      select: USER_SUMMARY_SELECT,
    })
  }

  updateProfile(id: string, changes: UserChanges): Promise<User> {
    return this.prisma.db.user.update({
      where: { id },
      data: changes,
      select: PUBLIC_USER_SELECT,
    })
  }

  updateBan(id: string, changes: UserBanChanges): Promise<AdminUserRow> {
    return this.prisma.db.user.update({
      where: { id },
      data: changes,
      select: ADMIN_USER_SELECT,
    })
  }

  async updatePasswordHash(id: string, passwordHash: string): Promise<void> {
    await this.prisma.db.user.update({ where: { id }, data: { passwordHash } })
  }

  async updateLastWorkspace(id: string, workspaceId: string): Promise<void> {
    await this.prisma.db.user.update({
      where: { id },
      data: { lastWorkspaceId: workspaceId },
    })
  }

  countByEmailSuffix(suffix: string): Promise<number> {
    return this.prisma.db.user.count({ where: { email: { endsWith: suffix } } })
  }

  async deleteByEmailSuffix(suffix: string): Promise<number> {
    const { count } = await this.prisma.db.user.deleteMany({
      where: { email: { endsWith: suffix } },
    })

    return count
  }
}
