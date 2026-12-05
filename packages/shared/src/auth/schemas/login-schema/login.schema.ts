import { z } from 'zod'
import { PASSWORD_MAX_LENGTH } from '@/auth/constants'
import { emailSchema } from '@/users/schemas'

export const loginRequestSchema = z.object({
  email: emailSchema,
  password: z.string().min(1).max(PASSWORD_MAX_LENGTH),
})
