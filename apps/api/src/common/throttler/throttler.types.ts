import type { ThrottlerStorage } from '@nestjs/throttler'

export interface RateLimitOptions {
  limit: number
  ttl: number
}

export type ThrottlerRecord = Awaited<ReturnType<ThrottlerStorage['increment']>>
