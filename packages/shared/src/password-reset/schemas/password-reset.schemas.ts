import { z } from 'zod'
import { passwordSchema } from '@/auth/schemas'

export const passwordResetLinkResponseSchema = z.object({
  token: z.string().min(1),
  expiresAt: z.iso.datetime(),
})

export const passwordResetStatusResponseSchema = z.object({
  expiresAt: z.iso.datetime(),
})

export const resetPasswordRequestSchema = z.object({ password: passwordSchema })
