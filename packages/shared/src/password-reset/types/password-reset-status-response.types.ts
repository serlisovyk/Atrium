import type { z } from 'zod'
import type { passwordResetStatusResponseSchema } from '@/password-reset/schemas'

export type PasswordResetStatusResponse = z.infer<
  typeof passwordResetStatusResponseSchema
>
