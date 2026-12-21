import { MS_PER_MINUTE } from '@shared/constants'

export const ACCESS_TOKEN_NOT_FOUND_MESSAGE = 'Access token not found'

export const ACCESS_TOKENS_SEGMENT = 'account/access-tokens'

export const ACCESS_TOKEN_DISPLAY_PREFIX_LENGTH = 12

export const LAST_USED_INTERVAL_MS = MS_PER_MINUTE

export const ACCESS_TOKEN_SELECT = {
  id: true,
  name: true,
  prefix: true,
  scopes: true,
  expiresAt: true,
  lastUsedAt: true,
  revokedAt: true,
  createdAt: true,
} as const

export const ACTIVE_ACCESS_TOKEN_SELECT = {
  id: true,
  userId: true,
  scopes: true,
} as const

export const ACCESS_TOKEN_ORDER = [{ createdAt: 'desc' }, { id: 'desc' }] as const
