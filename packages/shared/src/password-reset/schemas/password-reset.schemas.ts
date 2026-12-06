import { z } from 'zod'
import { passwordSchema } from '@/auth/schemas'
import { PASSWORD_RESET_TOKEN_MAX_LENGTH } from '../constants'

export const passwordResetLinkResponseSchema = z.object({
  token: z.string().min(1),
  expiresAt: z.iso.datetime(),
})

export const passwordResetStatusResponseSchema = z.object({
  expiresAt: z.iso.datetime(),
})

export const resetPasswordRequestSchema = z.object({ password: passwordSchema })

export const passwordResetTokenParamsSchema = z.object({
  token: z.string().min(1).max(PASSWORD_RESET_TOKEN_MAX_LENGTH),
})
