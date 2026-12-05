import { z } from 'zod'
import { userSchema } from '@/users/schemas'

export const accountResponseSchema = z.object({
  user: userSchema,
})
