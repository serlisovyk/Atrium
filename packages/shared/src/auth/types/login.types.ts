import type { z } from 'zod'
import type { loginRequestSchema, loginResponseSchema } from '@/auth/schemas'

export type LoginRequest = z.infer<typeof loginRequestSchema>

export type LoginResponse = z.infer<typeof loginResponseSchema>
