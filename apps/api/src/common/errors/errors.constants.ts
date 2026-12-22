import { HttpStatus } from '@nestjs/common'
import { ERROR_CODE, type ErrorCode, type ErrorResponse } from '@atrium/shared'

export const HTTP_HOST_TYPE = 'http'

export const INTERNAL_ERROR_RESPONSE: ErrorResponse = {
  error: { code: ERROR_CODE.INTERNAL, message: 'Internal server error' },
}

export const MIN_CLIENT_ERROR_STATUS = 400

export const MIN_SERVER_ERROR_STATUS = 500

export const STATUS_TO_ERROR_CODE: Partial<Record<number, ErrorCode>> = {
  [HttpStatus.BAD_REQUEST]: ERROR_CODE.VALIDATION_FAILED,
  [HttpStatus.UNAUTHORIZED]: ERROR_CODE.UNAUTHORIZED,
  [HttpStatus.FORBIDDEN]: ERROR_CODE.FORBIDDEN,
  [HttpStatus.NOT_FOUND]: ERROR_CODE.NOT_FOUND,
  [HttpStatus.CONFLICT]: ERROR_CODE.CONFLICT,
  [HttpStatus.TOO_MANY_REQUESTS]: ERROR_CODE.TOO_MANY_REQUESTS,
  [HttpStatus.SERVICE_UNAVAILABLE]: ERROR_CODE.SERVICE_UNAVAILABLE,
}
