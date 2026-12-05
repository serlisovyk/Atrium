import { z } from 'zod'
import { BAN_REASON_MAX_LENGTH, BAN_REASON_MIN_LENGTH } from '@/admin/constants'

export const banUserRequestSchema = z.object({
  reason: z.string().trim().min(BAN_REASON_MIN_LENGTH).max(BAN_REASON_MAX_LENGTH),
})
