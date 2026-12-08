import type { z } from 'zod'
import type { boardResponseSchema } from '@/tasks/schemas'

export type BoardResponse = z.infer<typeof boardResponseSchema>
