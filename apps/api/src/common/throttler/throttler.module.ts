import { Module } from '@nestjs/common'
import { ThrottlerModule as NestThrottlerModule } from '@nestjs/throttler'
import { getThrottlerConfig } from './throttler.config'

const RateLimitThrottlerModule = NestThrottlerModule.forRoot(getThrottlerConfig())

@Module({
  imports: [RateLimitThrottlerModule],
  exports: [RateLimitThrottlerModule],
})
export class ThrottlerModule {}
