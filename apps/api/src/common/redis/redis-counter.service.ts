import { Injectable, Logger } from '@nestjs/common'
import { RedisService } from './redis.service'
import { COUNTER_KEY_PREFIX, EMPTY_COUNTER } from './redis.constants'
import type { CounterState } from './redis.types'

@Injectable()
export class RedisCounter {
  private readonly logger = new Logger(RedisCounter.name)

  constructor(private readonly redis: RedisService) {}

  async hit(key: string, ttl: number): Promise<CounterState> {
    const storedKey = this.toStoredKey(key)

    try {
      const results = await this.redis
        .multi()
        .set(storedKey, 0, 'PX', ttl, 'NX')
        .incr(storedKey)
        .pttl(storedKey)
        .exec()

      return this.readHit(results)
    } catch (error) {
      return this.failOpen(error, EMPTY_COUNTER)
    }
  }

  async peek(key: string): Promise<CounterState> {
    const storedKey = this.toStoredKey(key)

    try {
      const [hits, ttlMs] = await Promise.all([
        this.redis.get(storedKey),
        this.redis.pttl(storedKey),
      ])

      return { hits: Number(hits ?? 0), ttlMs: Math.max(ttlMs, 0) }
    } catch (error) {
      return this.failOpen(error, EMPTY_COUNTER)
    }
  }

  async delete(key: string): Promise<void> {
    try {
      await this.redis.del(this.toStoredKey(key))
    } catch (error) {
      this.failOpen(error, undefined)
    }
  }

  private readHit(results: [Error | null, unknown][] | null): CounterState {
    const [, hits] = this.pick(results, 1)
    const [, ttlMs] = this.pick(results, 2)

    return { hits: Number(hits), ttlMs: Math.max(Number(ttlMs), 0) }
  }

  private pick(
    results: [Error | null, unknown][] | null,
    index: number,
  ): [Error | null, unknown] {
    const result = results?.[index]

    if (!result) throw new Error('Redis returned no result for the counter')

    const [error] = result

    if (error) throw error

    return result
  }

  private failOpen<T>(error: unknown, answer: T): T {
    const reason =
      error instanceof Error ? error.message || error.name : String(error)

    this.logger.error(`Redis counter failed, the limit is not applied: ${reason}`)

    return answer
  }

  private toStoredKey(key: string): string {
    return `${COUNTER_KEY_PREFIX}${key}`
  }
}
