import type { z } from 'zod'
import type { updateAccountRequestSchema } from '@/account/schemas'

export type UpdateAccountRequest = z.infer<typeof updateAccountRequestSchema>
