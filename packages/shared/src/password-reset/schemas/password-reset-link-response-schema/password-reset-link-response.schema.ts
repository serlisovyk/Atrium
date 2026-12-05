import { z } from 'zod'

export const passwordResetLinkResponseSchema = z.object({
  token: z.string().min(1),
  expiresAt: z.iso.datetime(),
})
