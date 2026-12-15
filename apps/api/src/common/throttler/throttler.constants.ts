import { MS_PER_MINUTE } from '@shared/constants'
import type { RateLimitOptions } from './throttler.types'

export const NO_BLOCK_DURATION = 0

export const DEFAULT_RATE_LIMIT: RateLimitOptions = {
  limit: 60,
  ttl: MS_PER_MINUTE,
}

export const THROTTLER_KEY_PREFIX = 'throttler:'
