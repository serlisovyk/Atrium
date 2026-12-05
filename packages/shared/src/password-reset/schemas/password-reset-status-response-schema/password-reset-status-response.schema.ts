import { z } from 'zod'

export const passwordResetStatusResponseSchema = z.object({
  expiresAt: z.iso.datetime(),
})
