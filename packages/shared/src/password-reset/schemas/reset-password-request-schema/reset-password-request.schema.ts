import { z } from 'zod'
import { passwordSchema } from '@/auth/schemas/password-schema'

export const resetPasswordRequestSchema = z.object({ password: passwordSchema })
