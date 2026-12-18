import { ConflictException, Injectable } from '@nestjs/common'
import { FIELD_ERROR_CODE, type Language, type User } from '@atrium/shared'
import { isNotFoundError, isUniqueConstraintError } from '@common/prisma'
import { UsersRepository } from './users.repository'
import { EMAIL_TAKEN_MESSAGE } from './users.constants'
import type {
  AdminUserPage,
  AdminUserRow,
  NewUser,
  UserBanChanges,
  UserChanges,
  UserCredentialsRow,
  UserSummaryRow,
} from './users.types'

@Injectable()
export class UsersService {
  constructor(private readonly usersRepository: UsersRepository) {}

  async create(data: NewUser): Promise<User> {
    try {
      return await this.usersRepository.create(data)
    } catch (error) {
      if (!isUniqueConstraintError(error)) throw error

      throw new ConflictException({
        message: EMAIL_TAKEN_MESSAGE,
        details: { email: FIELD_ERROR_CODE.EMAIL_TAKEN },
      })
    }
  }

  findByEmail(email: string): Promise<UserCredentialsRow | null> {
    return this.usersRepository.findByEmail(email)
  }

  findIdByEmail(email: string): Promise<string | null> {
    return this.usersRepository.findIdByEmail(email)
  }

  findPasswordHash(id: string): Promise<string | null> {
    return this.usersRepository.findPasswordHash(id)
  }

  findSummaryById(id: string): Promise<UserSummaryRow | null> {
    return this.usersRepository.findSummaryById(id)
  }

  exists(id: string): Promise<boolean> {
    return this.usersRepository.exists(id)
  }

  findLanguage(id: string): Promise<Language | null> {
    return this.usersRepository.findLanguage(id)
  }

  updatePasswordHash(id: string, passwordHash: string): Promise<void> {
    return this.usersRepository.updatePasswordHash(id, passwordHash)
  }

  findPublicById(id: string): Promise<User | null> {
    return this.usersRepository.findPublicOfActiveUser(id)
  }

  async update(id: string, changes: UserChanges): Promise<User | null> {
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
    return this.usersRepository.findPage(searchTerm, page, pageSize)
  }

  findIdsBySearchTerm(searchTerm: string): Promise<string[]> {
    return this.usersRepository.findIdsBySearchTerm(searchTerm)
  }

  findSummariesByIds(ids: string[]): Promise<UserSummaryRow[]> {
    return this.usersRepository.findSummariesByIds(ids)
  }

  ban(id: string, reason: string): Promise<AdminUserRow | null> {
    return this.updateBan(id, { bannedAt: new Date(), banReason: reason })
  }

  unban(id: string): Promise<AdminUserRow | null> {
    return this.updateBan(id, { bannedAt: null, banReason: null })
  }

  setLastWorkspace(id: string, workspaceId: string): Promise<void> {
    return this.usersRepository.updateLastWorkspace(id, workspaceId)
  }

  findLastWorkspaceId(id: string): Promise<string | null> {
    return this.usersRepository.findLastWorkspaceId(id)
  }

  private async updateBan(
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
