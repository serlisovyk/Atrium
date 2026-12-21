import {
  accessTokenScopeSchema,
  type AccessToken,
  type AccessTokenScope,
} from '@atrium/shared'
import type { Prisma } from '@common/prisma'
import { LAST_USED_INTERVAL_MS } from './access-tokens.constants'
import type { AccessTokenRow } from './access-tokens.types'

export function toScopes(values: string[]): AccessTokenScope[] {
  return values.map((value) => accessTokenScopeSchema.parse(value))
}

export function toAccessToken(row: AccessTokenRow): AccessToken {
  const { expiresAt, lastUsedAt, revokedAt, createdAt } = row

  return {
    id: row.id,
    name: row.name,
    prefix: row.prefix,
    scopes: toScopes(row.scopes),
    expiresAt: expiresAt?.toISOString() ?? null,
    lastUsedAt: lastUsedAt?.toISOString() ?? null,
    revokedAt: revokedAt?.toISOString() ?? null,
    createdAt: createdAt.toISOString(),
  }
}

export function toActiveTokenWhere(
  tokenHash: string,
  now: Date,
): Prisma.AccessTokenWhereInput {
  return {
    tokenHash,
    revokedAt: null,
    OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
    user: { bannedAt: null },
  }
}

export function toStaleLastUsedWhere(
  id: string,
  now: Date,
): Prisma.AccessTokenWhereInput {
  const threshold = new Date(now.getTime() - LAST_USED_INTERVAL_MS)

  return {
    id,
    OR: [{ lastUsedAt: null }, { lastUsedAt: { lte: threshold } }],
  }
}
