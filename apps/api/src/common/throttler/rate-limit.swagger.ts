import { ApiTooManyRequestsResponse } from '@nestjs/swagger'
import { ErrorResponseDto } from '@common/errors'
import { RATE_LIMIT_RETRY_AFTER_HEADER } from './throttler.constants'

export function RateLimitDocs() {
  return ApiTooManyRequestsResponse({
    description:
      'The client address is over the limit of the route; `Retry-After` holds the seconds to wait.',
    headers: {
      [RATE_LIMIT_RETRY_AFTER_HEADER]: {
        description: 'Whole seconds until the client may try again.',
        schema: { type: 'integer' },
      },
    },
    type: ErrorResponseDto,
  })
}
