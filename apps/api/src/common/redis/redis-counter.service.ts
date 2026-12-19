import { Injectable, Logger } from '@nestjs/common'
import { toErrorReason } from '@shared/utils'
import { RedisService } from './redis.service'
import {
  COUNTER_KEY_PREFIX,
  EMPTY_COUNTER,
  HIT_COUNT_INDEX,
  HIT_TTL_INDEX,
  SET_EXPIRY_MODE,
  SET_IF_ABSENT,
} from './redis.constants'
import type { CounterState, PipelineResult, PipelineResults } from './redis.types'

@Injectable()
export class RedisCounter {
  private readonly logger = new Logger(RedisCounter.name)

  constructor(private readonly redis: RedisService) {}

  async hit(key: string, ttl: number): Promise<CounterState> {
    const storedKey = this.toStoredKey(key)

    try {
      const results = await this.redis
        .multi()
        .set(storedKey, 0, SET_EXPIRY_MODE, ttl, SET_IF_ABSENT)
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

  async remove(key: string): Promise<void> {
    try {
      await this.redis.del(this.toStoredKey(key))
    } catch (error) {
      this.failOpen(error, undefined)
    }
  }

  private readHit(results: PipelineResults): CounterState {
    const [, hits] = this.pick(results, HIT_COUNT_INDEX)
    const [, ttlMs] = this.pick(results, HIT_TTL_INDEX)

    return { hits: Number(hits), ttlMs: Math.max(Number(ttlMs), 0) }
  }

  private pick(results: PipelineResults, index: number): PipelineResult {
    const result = results?.[index]

    if (!result) throw new Error('Redis returned no result for the counter')

    const [error] = result

    if (error) throw error

    return result
  }

  private failOpen<T>(error: unknown, answer: T): T {
    this.logger.error(
      `Redis counter failed, the limit is not applied: ${toErrorReason(error)}`,
    )

    return answer
  }

  private toStoredKey(key: string): string {
    return `${COUNTER_KEY_PREFIX}${key}`
  }
}
