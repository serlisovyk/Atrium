import type { z } from 'zod'
import type { authResponseSchema } from '@/auth/schemas'

export type AuthResponse = z.infer<typeof authResponseSchema>
