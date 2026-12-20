import { Logger } from '@nestjs/common'
import { afterEach, beforeAll, afterAll, describe, expect, test, vi } from 'vitest'
import { FailureLimiter, TooManyFailuresException } from '@common/failure-limiter'
import { COUNTER_KEY_PREFIX, RedisCounter, type RedisService } from '@common/redis'
import {
  createRedisService,
  UNREACHABLE_REDIS_URL,
} from '@tests/support/app/create-redis-service'

const DOWN_TIMEOUT_MS = 15_000

const OPTIONS = { limit: 3, ttl: 60_000 }

let redis: RedisService
let limiter: FailureLimiter

const keys: string[] = []

function newKey(): string {
  const key = `test:${crypto.randomUUID()}`

  keys.push(key)

  return key
}

async function recordFailures(target: FailureLimiter, key: string, count: number) {
  for (let attempt = 0; attempt < count; attempt += 1) {
    await target.recordFailure(key, OPTIONS)
  }
}

beforeAll(() => {
  redis = createRedisService(process.env.REDIS_URL ?? '')
  limiter = new FailureLimiter(new RedisCounter(redis))
})

afterEach(async () => {
  vi.restoreAllMocks()

  await Promise.all(keys.splice(0).map((key) => limiter.clear(key)))
})

afterAll(() => redis.onModuleDestroy())

describe('FailureLimiter on Redis', () => {
  test('lets a key through up to the limit and refuses the next attempt', async () => {
    const key = newKey()
    await recordFailures(limiter, key, OPTIONS.limit - 1)

    await expect(limiter.assertBelowLimit(key, OPTIONS)).resolves.toBeUndefined()

    await limiter.recordFailure(key, OPTIONS)

    await expect(limiter.assertBelowLimit(key, OPTIONS)).rejects.toBeInstanceOf(
      TooManyFailuresException,
    )
  })

  test('tells how many seconds are left of the window', async () => {
    const key = newKey()
    await recordFailures(limiter, key, OPTIONS.limit)

    const error = await limiter.assertBelowLimit(key, OPTIONS).then(
      () => undefined,
      (caught: unknown) => caught,
    )

    expect(error).toBeInstanceOf(TooManyFailuresException)

    if (!(error instanceof TooManyFailuresException)) return

    expect(error.retryAfterSeconds).toBeGreaterThan(0)
    expect(error.retryAfterSeconds).toBeLessThanOrEqual(OPTIONS.ttl / 1000)
  })

  test('keeps the keys apart', async () => {
    const key = newKey()
    await recordFailures(limiter, key, OPTIONS.limit)

    await expect(
      limiter.assertBelowLimit(newKey(), OPTIONS),
    ).resolves.toBeUndefined()
  })

  test('gives the counter a TTL in Redis', async () => {
    const key = newKey()

    await limiter.recordFailure(key, OPTIONS)

    const ttl = await redis.pttl(`${COUNTER_KEY_PREFIX}failures:${key}`)

    expect(ttl).toBeGreaterThan(0)
    expect(ttl).toBeLessThanOrEqual(OPTIONS.ttl)
  })

  test('survives re-creating the service and the connection', async () => {
    const key = newKey()
    await recordFailures(limiter, key, OPTIONS.limit)
    const newRedis = createRedisService(process.env.REDIS_URL ?? '')

    try {
      const restarted = new FailureLimiter(new RedisCounter(newRedis))

      await expect(restarted.assertBelowLimit(key, OPTIONS)).rejects.toBeInstanceOf(
        TooManyFailuresException,
      )
    } finally {
      newRedis.onModuleDestroy()
    }
  })

  test('is lifted by clear', async () => {
    const key = newKey()
    await recordFailures(limiter, key, OPTIONS.limit)

    await limiter.clear(key)

    await expect(limiter.assertBelowLimit(key, OPTIONS)).resolves.toBeUndefined()
  })
})

describe('FailureLimiter with Redis down', () => {
  test(
    'lets the attempt through and logs the error',
    async () => {
      const downRedis = createRedisService(UNREACHABLE_REDIS_URL)
      const error = vi.spyOn(Logger.prototype, 'error').mockReturnValue()

      try {
        const downLimiter = new FailureLimiter(new RedisCounter(downRedis))
        const key = newKey()

        await downLimiter.recordFailure(key, OPTIONS)

        await expect(
          downLimiter.assertBelowLimit(key, OPTIONS),
        ).resolves.toBeUndefined()
        await expect(downLimiter.clear(key)).resolves.toBeUndefined()
        expect(error).toHaveBeenCalled()
      } finally {
        downRedis.onModuleDestroy()
      }
    },
    DOWN_TIMEOUT_MS,
  )
})
