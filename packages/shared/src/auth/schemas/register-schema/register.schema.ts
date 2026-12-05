import { z } from 'zod'
import {
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  PASSWORD_REQUIRED_LENGTH,
} from '@/auth/constants'
import { NAME_MAX_LENGTH, NAME_MIN_LENGTH } from '@/users/constants'
import { emailSchema } from '@/users/schemas'

export const registerRequestSchema = z.object({
  email: emailSchema,
  name: z.string().trim().min(NAME_MIN_LENGTH).max(NAME_MAX_LENGTH),
  password: z
    .string()
    .min(PASSWORD_REQUIRED_LENGTH, { abort: true })
    .min(PASSWORD_MIN_LENGTH)
    .max(PASSWORD_MAX_LENGTH),
})
