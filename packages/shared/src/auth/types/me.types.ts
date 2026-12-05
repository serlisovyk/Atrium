import type { z } from 'zod'
import type { meResponseSchema } from '@/auth/schemas'

export type MeResponse = z.infer<typeof meResponseSchema>
