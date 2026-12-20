import type { AuditDetails } from '@atrium/shared'
import type { RateLimitOptions } from '@common/throttler'
import { MS_PER_HOUR, MS_PER_MINUTE } from '@shared/constants'

export const PASSWORD_RESET_SEGMENT = 'password-reset'

export const RESET_PAGE_PATH = '/reset'

export const CONSOLE_AUDIT_SOURCE = 'cli'

export const CONSOLE_AUDIT_DETAILS: AuditDetails = {
  source: CONSOLE_AUDIT_SOURCE,
}

export const RESET_LINK_NOT_FOUND_MESSAGE = 'Reset link not found'

export const RESET_LINK_SELECT = { expiresAt: true } as const

export const RESET_LINK_TTL_MS = 24 * MS_PER_HOUR

export const PASSWORD_RESET_RATE_LIMIT: RateLimitOptions = {
  limit: 10,
  ttl: 15 * MS_PER_MINUTE,
}
