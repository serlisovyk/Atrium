import type { RateLimitOptions } from '@common/throttler'
import { MS_PER_MINUTE } from '@shared/constants'

export const WRONG_PASSWORD_MESSAGE = 'The current password is wrong'

export const SERVER_ADMIN_DELETION_MESSAGE =
  'A server admin cannot delete their account while listed in ADMIN_EMAILS'

export const PASSWORD_CHANGE_RATE_LIMIT: RateLimitOptions = {
  limit: 5,
  ttl: 15 * MS_PER_MINUTE,
}

export const ACCOUNT_DELETION_RATE_LIMIT: RateLimitOptions = {
  limit: 5,
  ttl: 15 * MS_PER_MINUTE,
}
