import type { z } from 'zod'
import type {
  accountResponseSchema,
  updateAccountRequestSchema,
} from '@/account/schemas'

export type AccountResponse = z.infer<typeof accountResponseSchema>

export type UpdateAccountRequest = z.infer<typeof updateAccountRequestSchema>
