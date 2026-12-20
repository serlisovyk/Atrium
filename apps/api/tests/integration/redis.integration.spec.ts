import { describe, expect, test } from 'vitest'
import type { RedisService } from '@common/redis'
import {
  createRedisService,
  UNREACHABLE_REDIS_URL,
} from '@tests/support/app/create-redis-service'

async function withRedis<T>(
  redisUrl: string,
  run: (redis: RedisService) => Promise<T>,
): Promise<T> {
  const redis = createRedisService(redisUrl)

  try {
    return await run(redis)
  } finally {
    redis.onModuleDestroy()
  }
}

describe('RedisService', () => {
  test('reports the Redis of REDIS_URL as up', async () => {
    const isUp = await withRedis(process.env.REDIS_URL ?? '', (redis) =>
      redis.isUp(),
    )

    expect(isUp).toBe(true)
  })

  test('reports an unreachable Redis as down, without throwing', async () => {
    const isUp = await withRedis(UNREACHABLE_REDIS_URL, (redis) => redis.isUp())

    expect(isUp).toBe(false)
  })

  test('connects only when it is first used', async () => {
    const status = await withRedis(process.env.REDIS_URL ?? '', (redis) =>
      Promise.resolve(redis.status),
    )

    expect(status).toBe('wait')
  })
})
