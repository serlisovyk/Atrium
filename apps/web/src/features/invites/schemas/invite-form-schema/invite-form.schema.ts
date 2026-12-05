import { z } from 'zod'
import { memberRoleSchema } from '@atrium/shared'

export const inviteFormSchema = z.object({
  role: memberRoleSchema,
  expiresInDays: z.string(),
  maxUses: z.string(),
})
