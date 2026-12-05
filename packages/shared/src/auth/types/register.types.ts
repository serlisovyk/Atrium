import type { z } from 'zod'
import type { registerRequestSchema, registerResponseSchema } from '@/auth/schemas'

export type RegisterRequest = z.infer<typeof registerRequestSchema>

export type RegisterResponse = z.infer<typeof registerResponseSchema>
