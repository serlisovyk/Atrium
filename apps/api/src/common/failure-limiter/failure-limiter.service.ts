import { Injectable } from '@nestjs/common'
import { MS_PER_MINUTE, MS_PER_SECOND } from '@shared/constants'
import { TooManyFailuresException } from './too-many-failures.exception'
import type { FailureLimitOptions } from './failure-limiter.types'

@Injectable()
export class FailureLimiter {
  private readonly failures = new Map<string, number[]>()

  private nextSweepAt = 0

  assertBelowLimit(key: string, options: FailureLimitOptions): void {
    const { limit, ttl } = options

    const failures = this.recentFailures(key, ttl)

    if (failures.length < limit) return

    const oldest = failures[0] ?? Date.now()

    const secondsLeft = Math.ceil((oldest + ttl - Date.now()) / MS_PER_SECOND)

    throw new TooManyFailuresException(Math.max(secondsLeft, 1))
  }

  recordFailure(key: string, { ttl }: FailureLimitOptions): void {
    const now = Date.now()

    this.sweep(now, ttl)

    this.failures.set(key, [...this.recentFailures(key, ttl), now])
  }

  clear(key: string): void {
    this.failures.delete(key)
  }

  reset(): void {
    this.failures.clear()
  }

  private recentFailures(key: string, ttl: number): number[] {
    const threshold = Date.now() - ttl

    const failures = this.failures.get(key) ?? []

    return failures.filter((failedAt) => failedAt > threshold)
  }

  private sweep(now: number, ttl: number): void {
    if (now < this.nextSweepAt) return

    this.nextSweepAt = now + MS_PER_MINUTE

    for (const [key, failures] of this.failures) {
      const newest = failures.at(-1) ?? 0

      if (newest <= now - ttl) this.failures.delete(key)
    }
  }
}
