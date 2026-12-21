import type { AccessTokenScope } from '@atrium/shared'
import type { Prisma, SelectQuery } from '@common/prisma'
import type {
  ACCESS_TOKEN_SELECT,
  ACTIVE_ACCESS_TOKEN_SELECT,
} from './access-tokens.constants'

export type AccessTokenRow = Prisma.AccessTokenGetPayload<
  SelectQuery<typeof ACCESS_TOKEN_SELECT>
>

export type ActiveAccessTokenRow = Prisma.AccessTokenGetPayload<
  SelectQuery<typeof ACTIVE_ACCESS_TOKEN_SELECT>
>

export interface NewAccessToken {
  userId: string
  name: string
  prefix: string
  tokenHash: string
  scopes: AccessTokenScope[]
  expiresAt: Date | null
}

export interface ActiveAccessToken {
  id: string
  userId: string
  scopes: AccessTokenScope[]
}
