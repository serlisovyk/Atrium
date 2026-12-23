import { Injectable } from '@nestjs/common'
import type { Language } from '@atrium/shared'
import { PrismaService } from '@common/prisma'
import { lockUserAvatar, lockUserRow } from './users.sql'
import { toSearchFilter } from './users.utils'
import {
  ADMIN_USER_SELECT,
  PUBLIC_USER_SELECT,
  USER_CREDENTIALS_SELECT,
  USER_ID_SELECT,
  USER_PASSWORD_HASH_SELECT,
  USER_SUMMARY_SELECT,
  ADMIN_USER_ORDER,
} from './users.constants'
import type {
  AdminUserPage,
  AdminUserRow,
  LockedAvatar,
  NewUser,
  PublicUserRow,
  UserBanChanges,
  UserChanges,
  UserCredentialsRow,
  UserSummaryRow,
} from './users.types'

@Injectable()
export class UsersRepository {
  constructor(private readonly prisma: PrismaService) {}

  insert(data: NewUser): Promise<PublicUserRow> {
    return this.prisma.db.user.create({ data, select: PUBLIC_USER_SELECT })
  }

  selectByEmail(email: string): Promise<UserCredentialsRow | null> {
    return this.prisma.db.user.findUnique({
      where: { email },
      select: USER_CREDENTIALS_SELECT,
    })
  }

  async selectIdByEmail(email: string): Promise<string | null> {
    const user = await this.prisma.db.user.findUnique({
      where: { email },
      select: USER_ID_SELECT,
    })

    return user?.id ?? null
  }

  async selectPasswordHash(id: string): Promise<string | null> {
    const user = await this.prisma.db.user.findUnique({
      where: { id },
      select: USER_PASSWORD_HASH_SELECT,
    })

    return user?.passwordHash ?? null
  }

  selectSummaryById(id: string): Promise<UserSummaryRow | null> {
    return this.prisma.db.user.findUnique({
      where: { id },
      select: USER_SUMMARY_SELECT,
    })
  }

  async lockAvatar(id: string): Promise<LockedAvatar | null> {
    const [row] = await this.prisma.db.$queryRaw<LockedAvatar[]>(lockUserAvatar(id))

    return row ?? null
  }

  async lockRow(id: string): Promise<boolean> {
    const rows = await this.prisma.db.$queryRaw<unknown[]>(lockUserRow(id))

    return rows.length > 0
  }

  async delete(id: string): Promise<void> {
    await this.prisma.db.user.delete({ where: { id }, select: { id: true } })
  }

  async updateAvatar(id: string, avatarFileId: string | null): Promise<void> {
    await this.prisma.db.user.updateMany({ where: { id }, data: { avatarFileId } })
  }

  async exists(id: string): Promise<boolean> {
    const user = await this.prisma.db.user.findUnique({
      where: { id },
      select: USER_ID_SELECT,
    })

    return user !== null
  }

  async selectLanguage(id: string): Promise<Language | null> {
    const user = await this.prisma.db.user.findUnique({
      where: { id },
      select: { language: true },
    })

    return user?.language ?? null
  }

  async selectLastWorkspaceId(id: string): Promise<string | null> {
    const user = await this.prisma.db.user.findUnique({
      where: { id },
      select: { lastWorkspaceId: true },
    })

    return user?.lastWorkspaceId ?? null
  }

  selectPublicOfActiveUser(id: string): Promise<PublicUserRow | null> {
    return this.prisma.db.user.findUnique({
      where: { id, bannedAt: null },
      select: PUBLIC_USER_SELECT,
    })
  }

  async selectPage(
    searchTerm: string | undefined,
    page: number,
    pageSize: number,
  ): Promise<AdminUserPage> {
    const where = toSearchFilter(searchTerm)

    const [rows, total] = await Promise.all([
      this.prisma.db.user.findMany({
        where,
        select: ADMIN_USER_SELECT,
        orderBy: [...ADMIN_USER_ORDER],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.db.user.count({ where }),
    ])

    return { rows, total }
  }

  async selectIdsBySearchTerm(searchTerm: string): Promise<string[]> {
    const rows = await this.prisma.db.user.findMany({
      where: toSearchFilter(searchTerm),
      select: USER_ID_SELECT,
    })

    return rows.map(({ id }) => id)
  }

  selectSummariesByIds(ids: string[]): Promise<UserSummaryRow[]> {
    return this.prisma.db.user.findMany({
      where: { id: { in: ids } },
      select: USER_SUMMARY_SELECT,
    })
  }

  updateProfile(id: string, changes: UserChanges): Promise<PublicUserRow> {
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
}
