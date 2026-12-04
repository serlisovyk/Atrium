import type { z } from 'zod'
import type { ERROR_CODE } from '@/errors/constants'
import type { errorResponseSchema } from '@/errors/schemas'

export type ErrorCode = (typeof ERROR_CODE)[keyof typeof ERROR_CODE]

export type ErrorResponse = z.infer<typeof errorResponseSchema>
