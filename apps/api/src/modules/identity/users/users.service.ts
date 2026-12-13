import { ConflictException, Injectable } from '@nestjs/common'
import { FIELD_ERROR_CODE, type Language, type User } from '@atrium/shared'
import {
  isNotFoundError,
  isUniqueConstraintError,
  PrismaService,
  type DbClient,
} from '@common/prisma'
import { toSearchFilter } from './users.utils'
import {
  ADMIN_USER_SELECT,
  EMAIL_TAKEN_MESSAGE,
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
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async create(data: NewUser): Promise<User> {
    try {
      return await this.prisma.user.create({ data, select: PUBLIC_USER_SELECT })
    } catch (error) {
      if (!isUniqueConstraintError(error)) throw error

      throw new ConflictException({
        message: EMAIL_TAKEN_MESSAGE,
        details: { email: FIELD_ERROR_CODE.EMAIL_TAKEN },
      })
    }
  }

  findByEmail(email: string) {
    return this.prisma.user.findUnique({ where: { email } })
  }

  findById(id: string) {
    return this.prisma.user.findUnique({ where: { id } })
  }

  async exists(
    id: string,
    client: DbClient<'user'> = this.prisma,
  ): Promise<boolean> {
    const user = await client.user.findUnique({
      where: { id },
      select: { id: true },
    })

    return user !== null
  }

  async findLanguage(
    id: string,
    client: DbClient<'user'> = this.prisma,
  ): Promise<Language | null> {
    const user = await client.user.findUnique({
      where: { id },
      select: { language: true },
    })

    return user?.language ?? null
  }

  async updatePasswordHash(
    id: string,
    passwordHash: string,
    client: DbClient<'user'> = this.prisma,
  ): Promise<void> {
    await client.user.update({ where: { id }, data: { passwordHash } })
  }

  findPublicById(id: string): Promise<User | null> {
    return this.prisma.user.findUnique({
      where: { id, bannedAt: null },
      select: PUBLIC_USER_SELECT,
    })
  }

  async update(id: string, changes: UserChanges): Promise<User | null> {
    try {
      return await this.prisma.user.update({
        where: { id },
        data: changes,
        select: PUBLIC_USER_SELECT,
      })
    } catch (error) {
      if (isNotFoundError(error)) return null

      throw error
    }
  }

  async findPage(
    searchTerm: string | undefined,
    page: number,
    pageSize: number,
  ): Promise<AdminUserPage> {
    const where = toSearchFilter(searchTerm)

    const [rows, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        select: ADMIN_USER_SELECT,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.user.count({ where }),
    ])

    return { rows, total }
  }

  async findIdsBySearchTerm(searchTerm: string): Promise<string[]> {
    const rows = await this.prisma.user.findMany({
      where: toSearchFilter(searchTerm),
      select: USER_ID_SELECT,
    })

    return rows.map(({ id }) => id)
  }

  findSummariesByIds(ids: string[]): Promise<UserSummaryRow[]> {
    return this.prisma.user.findMany({
      where: { id: { in: ids } },
      select: USER_SUMMARY_SELECT,
    })
  }

  ban(
    id: string,
    reason: string,
    client: DbClient<'user'> = this.prisma,
  ): Promise<AdminUserRow | null> {
    return this.updateBan(id, { bannedAt: new Date(), banReason: reason }, client)
  }

  unban(
    id: string,
    client: DbClient<'user'> = this.prisma,
  ): Promise<AdminUserRow | null> {
    return this.updateBan(id, { bannedAt: null, banReason: null }, client)
  }

  async setLastWorkspace(id: string, workspaceId: string): Promise<void> {
    await this.prisma.user.update({
      where: { id },
      data: { lastWorkspaceId: workspaceId },
    })
  }

  private async updateBan(
    id: string,
    data: UserBanChanges,
    client: DbClient<'user'>,
  ): Promise<AdminUserRow | null> {
    try {
      return await client.user.update({
        where: { id },
        data,
        select: ADMIN_USER_SELECT,
      })
    } catch (error) {
      if (isNotFoundError(error)) return null

      throw error
    }
  }

  async findLastWorkspaceId(id: string): Promise<string | null> {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: { lastWorkspaceId: true },
    })

    return user?.lastWorkspaceId ?? null
  }
}
