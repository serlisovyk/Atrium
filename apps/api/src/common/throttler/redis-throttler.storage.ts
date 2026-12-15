import type { ThrottlerStorage } from '@nestjs/throttler'
import type { RedisCounter } from '@common/redis'
import { MS_PER_SECOND } from '@shared/constants'
import { THROTTLER_KEY_PREFIX } from './throttler.constants'
import type { ThrottlerRecord } from './throttler.types'

export class RedisThrottlerStorage implements ThrottlerStorage {
  constructor(private readonly counter: RedisCounter) {}

  async increment(
    key: string,
    ttl: number,
    limit: number,
  ): Promise<ThrottlerRecord> {
    const { hits, ttlMs } = await this.counter.hit(
      `${THROTTLER_KEY_PREFIX}${key}`,
      ttl,
    )

    const secondsLeft = Math.ceil(ttlMs / MS_PER_SECOND)

    const isBlocked = hits > limit

    return {
      totalHits: hits,
      timeToExpire: secondsLeft,
      isBlocked,
      timeToBlockExpire: isBlocked ? secondsLeft : 0,
    }
  }
}
