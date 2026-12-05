import type { z } from 'zod'
import type { ERROR_CODE, FIELD_ERROR_CODE } from '@/errors/constants'
import type { errorResponseSchema, fieldErrorsSchema } from '@/errors/schemas'

export type ErrorCode = (typeof ERROR_CODE)[keyof typeof ERROR_CODE]

export type FieldErrorCode = (typeof FIELD_ERROR_CODE)[keyof typeof FIELD_ERROR_CODE]

export type ErrorResponse = z.infer<typeof errorResponseSchema>

export type FieldErrors = z.infer<typeof fieldErrorsSchema>
