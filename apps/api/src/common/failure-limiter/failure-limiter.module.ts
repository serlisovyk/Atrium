import { Module } from '@nestjs/common'
import { FailureLimiter } from './failure-limiter.service'

@Module({
  providers: [FailureLimiter],
  exports: [FailureLimiter],
})
export class FailureLimiterModule {}
