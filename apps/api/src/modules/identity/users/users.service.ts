import { ConflictException, Injectable } from '@nestjs/common'
import {
  DEFAULT_LANGUAGE,
  FIELD_ERROR_CODE,
  type Language,
  type User,
} from '@atrium/shared'
import { AvatarUrlsService } from '@modules/platform/files/avatars'
import { isNotFoundError, isUniqueConstraintError } from '@common/prisma'
import { toDistinctIds } from '@shared/utils'
import { UsersRepository } from './users.repository'
import { toUserCredentials } from './users.utils'
import { EMAIL_TAKEN_MESSAGE } from './users.constants'
import type {
  AdminAccount,
  AdminAccountPage,
  LockedAvatar,
  NewUser,
  PasswordHolder,
  UserBanChanges,
  UserChanges,
  UserCredentials,
  UserSummary,
} from './users.types'

@Injectable()
export class UsersService {
  constructor(
    private readonly usersRepository: UsersRepository,
    private readonly avatarUrlsService: AvatarUrlsService,
  ) {}

  async create(data: NewUser): Promise<User> {
    try {
      const row = await this.usersRepository.insert(data)

      return await this.avatarUrlsService.replaceFile(row)
    } catch (error) {
      if (!isUniqueConstraintError(error)) throw error

      throw new ConflictException({
        message: EMAIL_TAKEN_MESSAGE,
        details: { email: FIELD_ERROR_CODE.EMAIL_TAKEN },
      })
    }
  }

  async findByEmail(email: string): Promise<UserCredentials | null> {
    const row = await this.usersRepository.selectByEmail(email)

    if (!row) return null

    const account = await this.avatarUrlsService.replaceFile(row)

    return toUserCredentials(account)
  }

  findIdByEmail(email: string): Promise<string | null> {
    return this.usersRepository.selectIdByEmail(email)
  }

  findPasswordHash(id: string): Promise<PasswordHolder | null> {
    return this.usersRepository.selectPasswordHash(id)
  }

  async findSummaryById(id: string): Promise<UserSummary | null> {
    const row = await this.usersRepository.selectSummaryById(id)

    return row && this.avatarUrlsService.replaceFile(row)
  }

  reserveAvatar(id: string): Promise<LockedAvatar | null> {
    return this.usersRepository.lockAvatar(id)
  }

  reserve(id: string): Promise<boolean> {
    return this.usersRepository.lockRow(id)
  }

  erase(id: string): Promise<void> {
    return this.usersRepository.delete(id)
  }

  changeAvatar(id: string, avatarFileId: string | null): Promise<void> {
    return this.usersRepository.updateAvatar(id, avatarFileId)
  }

  isKnown(id: string): Promise<boolean> {
    return this.usersRepository.exists(id)
  }

  async findLanguage(id: string): Promise<Language> {
    const language = await this.usersRepository.selectLanguage(id)

    return language ?? DEFAULT_LANGUAGE
  }

  changePasswordHash(id: string, passwordHash: string): Promise<void> {
    return this.usersRepository.updatePasswordHash(id, passwordHash)
  }

  async findPublicById(id: string): Promise<User | null> {
    const row = await this.usersRepository.selectPublicOfActiveUser(id)

    return row && this.avatarUrlsService.replaceFile(row)
  }

  async change(id: string, changes: UserChanges): Promise<User | null> {
    try {
      const row = await this.usersRepository.updateProfile(id, changes)

      return await this.avatarUrlsService.replaceFile(row)
    } catch (error) {
      if (isNotFoundError(error)) return null

      throw error
    }
  }

  async findPage(
    searchTerm: string | undefined,
    page: number,
    pageSize: number,
  ): Promise<AdminAccountPage> {
    const { rows, total } = await this.usersRepository.selectPage(
      searchTerm,
      page,
      pageSize,
    )

    return { rows: await this.avatarUrlsService.replaceFiles(rows), total }
  }

  findIdsBySearchTerm(searchTerm: string): Promise<string[]> {
    return this.usersRepository.selectIdsBySearchTerm(searchTerm)
  }

  async findSummariesByIds(ids: string[]): Promise<UserSummary[]> {
    const rows = await this.usersRepository.selectSummariesByIds(ids)

    return this.avatarUrlsService.replaceFiles(rows)
  }

  async findSummaryMap(
    ids: readonly (string | null)[],
  ): Promise<Map<string, UserSummary>> {
    const summaries = await this.findSummariesByIds(toDistinctIds(ids))

    return new Map(summaries.map((summary) => [summary.id, summary]))
  }

  ban(id: string, reason: string): Promise<AdminAccount | null> {
    return this.changeBan(id, { bannedAt: new Date(), banReason: reason })
  }

  unban(id: string): Promise<AdminAccount | null> {
    return this.changeBan(id, { bannedAt: null, banReason: null })
  }

  setLastWorkspace(id: string, workspaceId: string): Promise<void> {
    return this.usersRepository.updateLastWorkspace(id, workspaceId)
  }

  findLastWorkspaceId(id: string): Promise<string | null> {
    return this.usersRepository.selectLastWorkspaceId(id)
  }

  private async changeBan(
    id: string,
    changes: UserBanChanges,
  ): Promise<AdminAccount | null> {
    try {
      const row = await this.usersRepository.updateBan(id, changes)

      return await this.avatarUrlsService.replaceFile(row)
    } catch (error) {
      if (isNotFoundError(error)) return null

      throw error
    }
  }
}
