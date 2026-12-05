import type { z } from 'zod'
import type { registerRequestSchema } from '@/auth/schemas'

export type RegisterRequest = z.infer<typeof registerRequestSchema>
