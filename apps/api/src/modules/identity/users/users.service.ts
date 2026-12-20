import { ConflictException, Injectable } from '@nestjs/common'
import {
  DEFAULT_LANGUAGE,
  FIELD_ERROR_CODE,
  type Language,
  type User,
} from '@atrium/shared'
import { isNotFoundError, isUniqueConstraintError } from '@common/prisma'
import { toDistinctIds } from '@shared/utils'
import { UsersRepository } from './users.repository'
import { toUserCredentials } from './users.utils'
import { EMAIL_TAKEN_MESSAGE } from './users.constants'
import type {
  AdminUserPage,
  AdminUserRow,
  NewUser,
  UserBanChanges,
  UserChanges,
  UserCredentials,
  UserSummaryRow,
} from './users.types'

@Injectable()
export class UsersService {
  constructor(private readonly usersRepository: UsersRepository) {}

  async create(data: NewUser): Promise<User> {
    try {
      return await this.usersRepository.insert(data)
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

    return toUserCredentials(row)
  }

  findIdByEmail(email: string): Promise<string | null> {
    return this.usersRepository.selectIdByEmail(email)
  }

  findPasswordHash(id: string): Promise<string | null> {
    return this.usersRepository.selectPasswordHash(id)
  }

  findSummaryById(id: string): Promise<UserSummaryRow | null> {
    return this.usersRepository.selectSummaryById(id)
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

  findPublicById(id: string): Promise<User | null> {
    return this.usersRepository.selectPublicOfActiveUser(id)
  }

  async change(id: string, changes: UserChanges): Promise<User | null> {
    try {
      return await this.usersRepository.updateProfile(id, changes)
    } catch (error) {
      if (isNotFoundError(error)) return null

      throw error
    }
  }

  findPage(
    searchTerm: string | undefined,
    page: number,
    pageSize: number,
  ): Promise<AdminUserPage> {
    return this.usersRepository.selectPage(searchTerm, page, pageSize)
  }

  findIdsBySearchTerm(searchTerm: string): Promise<string[]> {
    return this.usersRepository.selectIdsBySearchTerm(searchTerm)
  }

  findSummariesByIds(ids: string[]): Promise<UserSummaryRow[]> {
    return this.usersRepository.selectSummariesByIds(ids)
  }

  async findSummaryMap(
    ids: readonly (string | null)[],
  ): Promise<Map<string, UserSummaryRow>> {
    const summaries = await this.findSummariesByIds(toDistinctIds(ids))

    return new Map(summaries.map((summary) => [summary.id, summary]))
  }

  async findNameMap(ids: readonly (string | null)[]): Promise<Map<string, string>> {
    const summaries = await this.findSummariesByIds(toDistinctIds(ids))

    return new Map(summaries.map(({ id, name }) => [id, name]))
  }

  ban(id: string, reason: string): Promise<AdminUserRow | null> {
    return this.changeBan(id, { bannedAt: new Date(), banReason: reason })
  }

  unban(id: string): Promise<AdminUserRow | null> {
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
  ): Promise<AdminUserRow | null> {
    try {
      return await this.usersRepository.updateBan(id, changes)
    } catch (error) {
      if (isNotFoundError(error)) return null

      throw error
    }
  }
}
