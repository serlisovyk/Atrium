import type { ThrottlerModuleOptions } from '@nestjs/throttler'
import { RATE_LIMIT_ERROR_MESSAGE } from '@shared/constants'
import { DEFAULT_RATE_LIMIT, NO_BLOCK_DURATION } from './throttler.constants'

export function getThrottlerConfig(): ThrottlerModuleOptions {
  return {
    throttlers: [{ ...DEFAULT_RATE_LIMIT, blockDuration: NO_BLOCK_DURATION }],
    errorMessage: RATE_LIMIT_ERROR_MESSAGE,
  }
}
