import { MS_PER_MINUTE } from '@shared/constants'
import type { RateLimitOptions } from './throttler.types'

export const RATE_LIMIT_ERROR_MESSAGE = 'Too many requests, try again later'

export const NO_BLOCK_DURATION = 0

export const RATE_LIMIT_RETRY_AFTER_HEADER = 'Retry-After'

export const DEFAULT_RATE_LIMIT: RateLimitOptions = {
  limit: 60,
  ttl: MS_PER_MINUTE,
}
