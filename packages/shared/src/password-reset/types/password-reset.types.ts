import type { z } from 'zod'
import type {
  passwordResetLinkResponseSchema,
  passwordResetStatusResponseSchema,
  resetPasswordRequestSchema,
} from '@/password-reset/schemas'

export type PasswordResetLinkResponse = z.infer<
  typeof passwordResetLinkResponseSchema
>

export type PasswordResetStatusResponse = z.infer<
  typeof passwordResetStatusResponseSchema
>

export type ResetPasswordRequest = z.infer<typeof resetPasswordRequestSchema>
