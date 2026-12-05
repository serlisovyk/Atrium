import { z } from 'zod'
import { NAME_MAX_LENGTH, NAME_MIN_LENGTH } from '@/users/constants'
import { emailSchema } from '@/users/schemas'
import { passwordSchema } from '../password-schema'

export const registerRequestSchema = z.object({
  email: emailSchema,
  name: z.string().trim().min(NAME_MIN_LENGTH).max(NAME_MAX_LENGTH),
  password: passwordSchema,
})
