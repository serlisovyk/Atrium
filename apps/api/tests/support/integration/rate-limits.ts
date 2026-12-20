import { COUNTER_KEY_PREFIX } from '@common/redis'
import { THROTTLER_KEY_PREFIX } from '@common/throttler'
import { createRedisService } from '@tests/support/app/create-redis-service'

export async function resetRedisRateLimits(): Promise<void> {
  const redis = createRedisService(process.env.REDIS_URL ?? '')

  try {
    const keys = await redis.keys(`${COUNTER_KEY_PREFIX}${THROTTLER_KEY_PREFIX}*`)

    if (keys.length > 0) await redis.del(...keys)
  } finally {
    redis.onModuleDestroy()
  }
}
