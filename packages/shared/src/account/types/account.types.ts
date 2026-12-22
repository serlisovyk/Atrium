import type { z } from 'zod'
import type {
  accountResponseSchema,
  setAvatarRequestSchema,
  updateAccountRequestSchema,
} from '@/account/schemas'

export type AccountResponse = z.infer<typeof accountResponseSchema>

export type UpdateAccountRequest = z.infer<typeof updateAccountRequestSchema>

export type SetAvatarRequest = z.infer<typeof setAvatarRequestSchema>
