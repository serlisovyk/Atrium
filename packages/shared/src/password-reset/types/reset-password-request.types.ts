import type { z } from 'zod'
import type { resetPasswordRequestSchema } from '@/password-reset/schemas'

export type ResetPasswordRequest = z.infer<typeof resetPasswordRequestSchema>
