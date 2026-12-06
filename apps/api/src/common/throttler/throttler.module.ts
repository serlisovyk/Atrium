import { Module } from '@nestjs/common'
import { ThrottlerModule as NestThrottlerModule } from '@nestjs/throttler'
import { FailureLimiter } from './failure-limiter.service'
import { getThrottlerConfig } from './throttler.config'

const RateLimitThrottlerModule = NestThrottlerModule.forRoot(getThrottlerConfig())

@Module({
  imports: [RateLimitThrottlerModule],
  providers: [FailureLimiter],
  exports: [RateLimitThrottlerModule, FailureLimiter],
})
export class ThrottlerModule {}
