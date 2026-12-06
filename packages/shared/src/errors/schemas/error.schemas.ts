import { z } from 'zod'
import { FIELD_ERROR_CODE } from '@/errors/constants'

export const errorResponseSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    details: z.unknown().optional(),
  }),
})

export const fieldErrorsSchema = z.record(z.string(), z.enum(FIELD_ERROR_CODE))
