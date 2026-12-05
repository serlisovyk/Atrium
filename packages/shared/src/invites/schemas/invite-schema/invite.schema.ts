import { z } from 'zod'
import { memberRoleSchema } from '@/workspaces/schemas'

export const inviteSchema = z.object({
  id: z.uuid(),
  role: memberRoleSchema,
  expiresAt: z.iso.datetime(),
  maxUses: z.number().int().positive().nullable(),
  usedCount: z.number().int().nonnegative(),
  createdAt: z.iso.datetime(),
  createdBy: z.object({ id: z.uuid(), name: z.string() }),
})
