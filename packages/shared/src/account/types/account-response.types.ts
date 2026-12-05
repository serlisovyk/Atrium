import type { z } from 'zod'
import type { accountResponseSchema } from '@/account/schemas'

export type AccountResponse = z.infer<typeof accountResponseSchema>
