import { ConfigService } from '@nestjs/config'
import { describe, expect, test } from 'vitest'
import { validateEnv, type AppEnv } from '@common/config'
import { RedisService } from '@common/redis'

const UNREACHABLE_REDIS_URL = 'redis://localhost:1'

const DATABASE_URL = 'postgresql://atrium:atrium@localhost:5432/atrium'

const WEB_URL = 'http://localhost:5173'

const JWT_ACCESS_SECRET = 'test-access-secret-of-at-least-32-chars'

async function withRedis<T>(
  redisUrl: string,
  run: (redis: RedisService) => Promise<T>,
): Promise<T> {
  const configService = new ConfigService<AppEnv, true>(
    validateEnv({
      DATABASE_URL,
      REDIS_URL: redisUrl,
      WEB_URL,
      JWT_ACCESS_SECRET,
    }),
  )
  const redis = new RedisService(configService)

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
