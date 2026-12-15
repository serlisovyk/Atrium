import { Module } from '@nestjs/common'
import { ThrottlerModule as NestThrottlerModule } from '@nestjs/throttler'
import { RedisCounter } from '@common/redis'
import { getThrottlerConfig } from './throttler.config'

const RateLimitThrottlerModule = NestThrottlerModule.forRootAsync({
  inject: [RedisCounter],
  useFactory: getThrottlerConfig,
})

@Module({
  imports: [RateLimitThrottlerModule],
  exports: [RateLimitThrottlerModule],
})
export class ThrottlerModule {}
