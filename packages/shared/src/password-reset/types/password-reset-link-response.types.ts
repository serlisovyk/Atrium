import type { z } from 'zod'
import type { passwordResetLinkResponseSchema } from '@/password-reset/schemas'

export type PasswordResetLinkResponse = z.infer<
  typeof passwordResetLinkResponseSchema
>
