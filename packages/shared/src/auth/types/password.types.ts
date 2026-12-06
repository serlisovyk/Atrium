import type { z } from 'zod'
import type { changePasswordRequestSchema } from '@/auth/schemas'

export type ChangePasswordRequest = z.infer<typeof changePasswordRequestSchema>
