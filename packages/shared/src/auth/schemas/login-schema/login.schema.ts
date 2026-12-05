import { z } from 'zod'
import { PASSWORD_MAX_LENGTH } from '@/auth/constants'
import { emailSchema, userSchema } from '@/users/schemas'

export const loginRequestSchema = z.object({
  email: emailSchema,
  password: z.string().min(1).max(PASSWORD_MAX_LENGTH),
})

export const loginResponseSchema = z.object({
  accessToken: z.string(),
  user: userSchema,
})
