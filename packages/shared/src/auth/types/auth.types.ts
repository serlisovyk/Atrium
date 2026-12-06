import type { z } from 'zod'
import type {
  authResponseSchema,
  loginRequestSchema,
  meResponseSchema,
  registerRequestSchema,
} from '@/auth/schemas'

export type RegisterRequest = z.infer<typeof registerRequestSchema>

export type LoginRequest = z.infer<typeof loginRequestSchema>

export type AuthResponse = z.infer<typeof authResponseSchema>

export type MeResponse = z.infer<typeof meResponseSchema>
