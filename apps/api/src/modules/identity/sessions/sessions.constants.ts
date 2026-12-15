import { MS_PER_DAY, MS_PER_SECOND } from '@shared/constants'

export const REFRESH_TOKEN_TTL_DAYS = 30

export const REFRESH_TOKEN_TTL_MS = REFRESH_TOKEN_TTL_DAYS * MS_PER_DAY

export const REFRESH_REUSE_WINDOW_MS = 10 * MS_PER_SECOND

export const SESSION_BUS_EVENT = {
  ENDED: 'session.ended',
} as const
