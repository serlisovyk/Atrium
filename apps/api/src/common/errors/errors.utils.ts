import { HttpException } from '@nestjs/common'
import { ZodValidationException } from 'nestjs-zod'
import { z } from 'zod'
import {
  ERROR_CODE,
  toFieldErrorCode,
  type ErrorCode,
  type FieldErrors,
} from '@atrium/shared'
import {
  MIN_CLIENT_ERROR_STATUS,
  MIN_SERVER_ERROR_STATUS,
  STATUS_TO_ERROR_CODE,
} from './errors.constants'
import type { HttpErrorInfo } from './errors.types'

export function toHttpError(exception: unknown): HttpErrorInfo | undefined {
  if (exception instanceof HttpException) {
    return { status: exception.getStatus(), message: exception.message }
  }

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

  const codes = Object.values(ERROR_CODE)

  return codes.find((code) => code === response.code)
}

function toFieldErrors(zodError: unknown): FieldErrors | undefined {
  if (!(zodError instanceof z.ZodError)) return

  const fieldErrors: FieldErrors = {}

  for (const issue of zodError.issues) {
    const field = issue.path.map(String).join('.')

    if (field && !Object.hasOwn(fieldErrors, field)) {
      fieldErrors[field] = toFieldErrorCode(issue)
    }
  }

  const hasFieldErrors = Object.keys(fieldErrors).length > 0

  if (!hasFieldErrors) return

  return fieldErrors
}

export function toErrorDetails(exception: unknown): unknown {
  if (exception instanceof ZodValidationException) {
    return toFieldErrors(exception.getZodError())
  }

  if (!(exception instanceof HttpException)) return

  const response = exception.getResponse()

  if (typeof response === 'string') return

  if (!('details' in response)) return

  return response.details
}
