import { z } from 'zod'
import { PASSWORD_MAX_LENGTH } from '@/auth/constants'
import { emailSchema, nameSchema, userSchema } from '@/users/schemas'
import { passwordSchema } from './password.schemas'

export const registerRequestSchema = z.object({
  email: emailSchema,
  name: nameSchema,
  password: passwordSchema,
})

export const loginRequestSchema = z.object({
  email: emailSchema,
  password: z.string().min(1).max(PASSWORD_MAX_LENGTH),
})

export const authResponseSchema = z.object({
  accessToken: z.string(),
  user: userSchema,
})

export const meResponseSchema = z.object({
  user: userSchema,
  isServerAdmin: z.boolean(),
})
