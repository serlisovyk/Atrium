import { isAxiosError } from 'axios'
import { errorResponseSchema, fieldErrorsSchema } from '@atrium/shared'
import type { ParsedApiError } from '../../types'

export function parseApiError(error: unknown): ParsedApiError {
  if (!isAxiosError(error)) return { code: undefined, fieldErrors: {} }

  const body = errorResponseSchema.safeParse(error.response?.data)

  if (!body.success) return { code: undefined, fieldErrors: {} }

  const { code, details } = body.data.error

  const fieldErrors = fieldErrorsSchema.safeParse(details)

  return { code, fieldErrors: fieldErrors.data ?? {} }
}
