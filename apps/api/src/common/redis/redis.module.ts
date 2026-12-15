import { Global, Module } from '@nestjs/common'
import { RedisCounter } from './redis-counter.service'
import { RedisService } from './redis.service'

@Global()
@Module({
  providers: [RedisService, RedisCounter],
  exports: [RedisService, RedisCounter],
})
export class RedisModule {}
