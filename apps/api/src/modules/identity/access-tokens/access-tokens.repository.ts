import { Injectable } from '@nestjs/common'
import { PrismaService } from '@common/prisma'
import { toActiveTokenWhere, toStaleLastUsedWhere } from './access-tokens.utils'
import {
  ACCESS_TOKEN_ORDER,
  ACCESS_TOKEN_SELECT,
  ACTIVE_ACCESS_TOKEN_SELECT,
} from './access-tokens.constants'
import type {
  AccessTokenRow,
  ActiveAccessTokenRow,
  NewAccessToken,
} from './access-tokens.types'

@Injectable()
export class AccessTokensRepository {
  constructor(private readonly prisma: PrismaService) {}

  countOfUser(userId: string): Promise<number> {
    return this.prisma.db.accessToken.count({ where: { userId } })
  }

  insert(data: NewAccessToken): Promise<AccessTokenRow> {
    return this.prisma.db.accessToken.create({
      data,
      select: ACCESS_TOKEN_SELECT,
    })
  }

  selectActiveByHash(
    tokenHash: string,
    now: Date,
  ): Promise<ActiveAccessTokenRow | null> {
    return this.prisma.db.accessToken.findFirst({
      where: toActiveTokenWhere(tokenHash, now),
      select: ACTIVE_ACCESS_TOKEN_SELECT,
    })
  }

  selectOfUser(userId: string, id: string): Promise<AccessTokenRow | null> {
    return this.prisma.db.accessToken.findFirst({
      where: { id, userId },
      select: ACCESS_TOKEN_SELECT,
    })
  }

  selectPageOfUser(
    userId: string,
    page: number,
    pageSize: number,
  ): Promise<AccessTokenRow[]> {
    return this.prisma.db.accessToken.findMany({
      where: { userId },
      select: ACCESS_TOKEN_SELECT,
      orderBy: [...ACCESS_TOKEN_ORDER],
      skip: (page - 1) * pageSize,
      take: pageSize,
    })
  }

  async updateLastUsedAt(id: string, now: Date): Promise<void> {
    await this.prisma.db.accessToken.updateMany({
      where: toStaleLastUsedWhere(id, now),
      data: { lastUsedAt: now },
    })
  }

  async updateRevokedAt(id: string, now: Date): Promise<void> {
    await this.prisma.db.accessToken.updateMany({
      where: { id, revokedAt: null },
      data: { revokedAt: now },
    })
  }
}
