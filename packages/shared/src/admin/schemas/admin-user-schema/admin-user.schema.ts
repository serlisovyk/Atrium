import { z } from 'zod'

export const adminUserSchema = z.object({
  id: z.uuid(),
  email: z.email(),
  name: z.string(),
  createdAt: z.iso.datetime(),
  bannedAt: z.iso.datetime().nullable(),
  banReason: z.string().nullable(),
})
