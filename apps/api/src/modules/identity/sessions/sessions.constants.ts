import { MS_PER_DAY, MS_PER_SECOND } from '@shared/constants'

export const UNAUTHORIZED_MESSAGE = 'Authentication is required'

export const REFRESH_TOKEN_TTL_DAYS = 30

export const REFRESH_TOKEN_TTL_MS = REFRESH_TOKEN_TTL_DAYS * MS_PER_DAY

export const REFRESH_REUSE_WINDOW_MS = 10 * MS_PER_SECOND

export const REFRESH_TOKEN_ROTATION_SELECT = {
  userId: true,
  sessionId: true,
  expiresAt: true,
  rotatedAt: true,
} as const

export const SESSION_BUS_EVENT = {
  ENDED: 'session.ended',
} as const
