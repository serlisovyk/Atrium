import { z } from 'zod'
import { emailSchema, nameSchema } from '@/users/schemas'
import { passwordSchema } from '../password-schema'

export const registerRequestSchema = z.object({
  email: emailSchema,
  name: nameSchema,
  password: passwordSchema,
})
