import { z } from 'zod'
import { userSchema } from '@/users/schemas'

export const meResponseSchema = z.object({
  user: userSchema,
})
