import { Injectable } from '@nestjs/common'
import { RedisCounter } from '@common/redis'
import { MS_PER_SECOND } from '@shared/constants'
import { TooManyFailuresException } from './too-many-failures.exception'
import { FAILURE_KEY_PREFIX } from './failure-limiter.constants'
import type { FailureLimitOptions } from './failure-limiter.types'

@Injectable()
export class FailureLimiter {
  constructor(private readonly counter: RedisCounter) {}

  async assertBelowLimit(key: string, options: FailureLimitOptions): Promise<void> {
    const { limit } = options

    const { hits, ttlMs } = await this.counter.peek(this.toCounterKey(key))

    if (hits < limit) return

    throw new TooManyFailuresException(Math.max(Math.ceil(ttlMs / MS_PER_SECOND), 1))
  }

  async recordFailure(key: string, { ttl }: FailureLimitOptions): Promise<void> {
    await this.counter.hit(this.toCounterKey(key), ttl)
  }

  async clear(key: string): Promise<void> {
    await this.counter.delete(this.toCounterKey(key))
  }

  private toCounterKey(key: string): string {
    return `${FAILURE_KEY_PREFIX}${key}`
  }
}
