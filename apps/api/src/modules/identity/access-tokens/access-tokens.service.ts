import { Injectable, NotFoundException } from '@nestjs/common'
import {
  ACCESS_TOKEN_PREFIX,
  AUDIT_EVENT_TYPE,
  type AccessTokensResponse,
  type CreateAccessTokenRequest,
  type CreateAccessTokenResponse,
  type PageQuery,
} from '@atrium/shared'
import { AuditService } from '@modules/platform/audit'
import { PrismaService } from '@common/prisma'
import { generateToken, hashToken } from '@shared/utils'
import { AccessTokensRepository } from './access-tokens.repository'
import { toAccessToken, toScopes } from './access-tokens.utils'
import {
  ACCESS_TOKEN_DISPLAY_PREFIX_LENGTH,
  ACCESS_TOKEN_NOT_FOUND_MESSAGE,
} from './access-tokens.constants'
import type { ActiveAccessToken } from './access-tokens.types'

@Injectable()
export class AccessTokensService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly accessTokensRepository: AccessTokensRepository,
    private readonly auditService: AuditService,
  ) {}

  async create(
    userId: string,
    request: CreateAccessTokenRequest,
  ): Promise<CreateAccessTokenResponse> {
    const { name, scopes, expiresAt } = request

    const token = `${ACCESS_TOKEN_PREFIX}${generateToken()}`

    const row = await this.prisma.runTransaction(async () => {
      const insertedRow = await this.accessTokensRepository.insert({
        userId,
        name,
        scopes,
        prefix: token.slice(0, ACCESS_TOKEN_DISPLAY_PREFIX_LENGTH),
        tokenHash: hashToken(token),
        expiresAt: expiresAt === null ? null : new Date(expiresAt),
      })

      await this.auditService.record({
        type: AUDIT_EVENT_TYPE.ACCESS_TOKEN_CREATED,
        actorId: userId,
        details: { name },
      })

      return insertedRow
    })

    return { token, accessToken: toAccessToken(row) }
  }

  async findActive(token: string): Promise<ActiveAccessToken | null> {
    const now = new Date()

    const row = await this.accessTokensRepository.selectActiveByHash(
      hashToken(token),
      now,
    )

    if (!row) return null

    await this.accessTokensRepository.updateLastUsedAt(row.id, now)

    return { id: row.id, userId: row.userId, scopes: toScopes(row.scopes) }
  }

  async list(
    userId: string,
    { page, pageSize }: PageQuery,
  ): Promise<AccessTokensResponse> {
    const [rows, total] = await Promise.all([
      this.accessTokensRepository.selectPageOfUser(userId, page, pageSize),
      this.accessTokensRepository.countOfUser(userId),
    ])

    return { accessTokens: rows.map(toAccessToken), total, page, pageSize }
  }

  async revoke(userId: string, id: string): Promise<void> {
    await this.prisma.runTransaction(async () => {
      const row = await this.accessTokensRepository.selectOfUser(userId, id)

      if (!row) throw new NotFoundException(ACCESS_TOKEN_NOT_FOUND_MESSAGE)

      if (row.revokedAt) return

      await this.accessTokensRepository.updateRevokedAt(id, new Date())

      await this.auditService.record({
        type: AUDIT_EVENT_TYPE.ACCESS_TOKEN_REVOKED,
        actorId: userId,
        details: { name: row.name },
      })
    })
  }
}
