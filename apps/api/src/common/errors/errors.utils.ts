import { HttpException } from '@nestjs/common'
import { ERROR_CODE, type ErrorCode } from '@atrium/shared'
import {
  MIN_CLIENT_ERROR_STATUS,
  MIN_SERVER_ERROR_STATUS,
  STATUS_TO_ERROR_CODE,
} from './errors.constants'

export function toHttpError(
  exception: unknown,
): { status: number; message: string } | undefined {
  if (exception instanceof HttpException) {
    return { status: exception.getStatus(), message: exception.message }
  }

  if (!(exception instanceof Error) || !('status' in exception)) {
    return undefined
  }

  const { status } = exception
  const isExposed = 'expose' in exception && exception.expose === true

  if (typeof status !== 'number' || !isExposed) {
    return undefined
  }

  return { status, message: exception.message }
}

export function toErrorCode(status: number): ErrorCode | undefined {
  const isClientError =
    status >= MIN_CLIENT_ERROR_STATUS && status < MIN_SERVER_ERROR_STATUS
  const fallbackCode = isClientError ? ERROR_CODE.BAD_REQUEST : undefined

  return STATUS_TO_ERROR_CODE[status] ?? fallbackCode
}
