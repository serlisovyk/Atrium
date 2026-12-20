import { Logger } from '@nestjs/common'
import { afterEach, beforeAll, afterAll, describe, expect, test, vi } from 'vitest'
import { RedisCounter, type RedisService } from '@common/redis'
import {
  createRedisService,
  UNREACHABLE_REDIS_URL,
} from '@tests/support/app/create-redis-service'

const WINDOW_MS = 60_000

const DOWN_TIMEOUT_MS = 15_000

const EMPTY_COUNTER = { hits: 0, ttlMs: 0 }

let redis: RedisService
let counter: RedisCounter

const keys: string[] = []

function newKey(): string {
  const key = `test:${crypto.randomUUID()}`

  keys.push(key)

  return key
}

beforeAll(() => {
  redis = createRedisService(process.env.REDIS_URL ?? '')
  counter = new RedisCounter(redis)
})

afterEach(async () => {
  vi.restoreAllMocks()

  await Promise.all(keys.splice(0).map((key) => counter.remove(key)))
})

afterAll(() => redis.onModuleDestroy())

describe('RedisCounter', () => {
  test('counts the hits of a key and keeps the keys apart', async () => {
    const key = newKey()
    const otherKey = newKey()

    const first = await counter.hit(key, WINDOW_MS)
    const second = await counter.hit(key, WINDOW_MS)
    const other = await counter.hit(otherKey, WINDOW_MS)

    expect([first.hits, second.hits, other.hits]).toEqual([1, 2, 1])
  })

  test('gives every counter a TTL, which a later hit does not extend', async () => {
    const key = newKey()

    const first = await counter.hit(key, WINDOW_MS)
    const second = await counter.hit(key, WINDOW_MS)

    expect(first.ttlMs).toBeGreaterThan(0)
    expect(first.ttlMs).toBeLessThanOrEqual(WINDOW_MS)
    expect(second.ttlMs).toBeLessThanOrEqual(first.ttlMs)
  })

  test('reads a counter without counting', async () => {
    const key = newKey()
    await counter.hit(key, WINDOW_MS)

    const peeked = await counter.peek(key)
    const again = await counter.peek(key)

    expect(peeked.hits).toBe(1)
    expect(peeked.ttlMs).toBeGreaterThan(0)
    expect(again.hits).toBe(1)
  })

  test('reads an unknown key as an empty counter', async () => {
    expect(await counter.peek(newKey())).toEqual(EMPTY_COUNTER)
  })

  test('deletes a counter', async () => {
    const key = newKey()
    await counter.hit(key, WINDOW_MS)

    await counter.remove(key)

    expect(await counter.peek(key)).toEqual(EMPTY_COUNTER)
  })

  test('is seen by another instance over the same Redis', async () => {
    const key = newKey()
    await counter.hit(key, WINDOW_MS)
    const otherRedis = createRedisService(process.env.REDIS_URL ?? '')

    try {
      const second = await new RedisCounter(otherRedis).hit(key, WINDOW_MS)

      expect(second.hits).toBe(2)
    } finally {
      otherRedis.onModuleDestroy()
    }
  })
})

describe('RedisCounter with Redis down', () => {
  test(
    'answers every call as an empty counter and logs the error',
    async () => {
      const downRedis = createRedisService(UNREACHABLE_REDIS_URL)
      const error = vi.spyOn(Logger.prototype, 'error').mockReturnValue()

      try {
        const downCounter = new RedisCounter(downRedis)

        const hit = await downCounter.hit(newKey(), WINDOW_MS)
        const peek = await downCounter.peek(newKey())

        await expect(downCounter.remove(newKey())).resolves.toBeUndefined()

        expect(hit).toEqual(EMPTY_COUNTER)
        expect(peek).toEqual(EMPTY_COUNTER)
        expect(error).toHaveBeenCalledTimes(3)
      } finally {
        downRedis.onModuleDestroy()
      }
    },
    DOWN_TIMEOUT_MS,
  )
})
