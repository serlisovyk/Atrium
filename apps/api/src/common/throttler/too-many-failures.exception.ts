import { ThrottlerException } from '@nestjs/throttler'
import { RATE_LIMIT_ERROR_MESSAGE } from './throttler.constants'

export class TooManyFailuresException extends ThrottlerException {
  constructor(readonly retryAfterSeconds: number) {
    super(RATE_LIMIT_ERROR_MESSAGE)
  }
}
