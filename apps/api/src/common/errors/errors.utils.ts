import { HttpException } from '@nestjs/common'
import { ZodValidationException } from 'nestjs-zod'
import { z } from 'zod'
import { ERROR_CODE, type ErrorCode } from '@atrium/shared'
import {
  MIN_CLIENT_ERROR_STATUS,
  MIN_SERVER_ERROR_STATUS,
  STATUS_TO_ERROR_CODE,
} from './errors.constants'

export function toHttpError(
  exception: unknown,
): { status: number; message: string } | undefined {
  if (exception instanceof HttpException)
    return { status: exception.getStatus(), message: exception.message }

  if (!(exception instanceof Error) || !('status' in exception)) return

  const { status } = exception

  const isExposed = 'expose' in exception && exception.expose === true

  if (typeof status !== 'number' || !isExposed) return

  return { status, message: exception.message }
}

export function toErrorCode(status: number): ErrorCode | undefined {
  const isClientError =
    status >= MIN_CLIENT_ERROR_STATUS && status < MIN_SERVER_ERROR_STATUS

  const fallbackCode = isClientError ? ERROR_CODE.BAD_REQUEST : undefined

  return STATUS_TO_ERROR_CODE[status] ?? fallbackCode
}

export function toExceptionCode(exception: unknown): ErrorCode | undefined {
  if (!(exception instanceof HttpException)) return

  const response = exception.getResponse()

  if (typeof response === 'string' || !('code' in response)) return

  return Object.values(ERROR_CODE).find((code) => code === response.code)
}

function toFieldMessages(zodError: unknown): Record<string, string> | undefined {
  if (!(zodError instanceof z.ZodError)) return

  const messages: Record<string, string> = {}

  for (const { path, message } of zodError.issues) {
    const field = path.map(String).join('.')

    if (field && !Object.hasOwn(messages, field)) messages[field] = message
  }

  const hasMessages = Object.keys(messages).length > 0

  return hasMessages ? messages : undefined
}

export function toErrorDetails(exception: unknown): unknown {
  if (exception instanceof ZodValidationException)
    return toFieldMessages(exception.getZodError())

  if (!(exception instanceof HttpException)) return

  const response = exception.getResponse()

  if (typeof response === 'string') return

  return 'details' in response ? response.details : undefined
}
