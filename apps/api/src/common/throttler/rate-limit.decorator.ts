import { applyDecorators, UseGuards } from '@nestjs/common'
import { Throttle, ThrottlerGuard } from '@nestjs/throttler'
import { NO_BLOCK_DURATION } from './throttler.constants'
import type { RateLimitOptions } from './throttler.types'

export function RateLimit(options: RateLimitOptions) {
  const { limit, ttl } = options

  return applyDecorators(
    UseGuards(ThrottlerGuard),
    Throttle({
      default: { limit, ttl, blockDuration: NO_BLOCK_DURATION },
    }),
  )
}
