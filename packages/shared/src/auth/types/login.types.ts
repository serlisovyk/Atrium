import type { z } from 'zod'
import type { loginRequestSchema } from '@/auth/schemas'

export type LoginRequest = z.infer<typeof loginRequestSchema>
