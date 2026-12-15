import type { ThrottlerModuleOptions } from '@nestjs/throttler'
import type { RedisCounter } from '@common/redis'
import { RATE_LIMIT_ERROR_MESSAGE } from '@shared/constants'
import { DEFAULT_RATE_LIMIT, NO_BLOCK_DURATION } from './throttler.constants'
import { RedisThrottlerStorage } from './redis-throttler.storage'

export function getThrottlerConfig(counter: RedisCounter): ThrottlerModuleOptions {
  return {
    throttlers: [{ ...DEFAULT_RATE_LIMIT, blockDuration: NO_BLOCK_DURATION }],
    errorMessage: RATE_LIMIT_ERROR_MESSAGE,
    storage: new RedisThrottlerStorage(counter),
  }
}
