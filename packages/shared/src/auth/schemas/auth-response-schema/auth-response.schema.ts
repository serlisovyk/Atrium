import { z } from 'zod'
import { userSchema } from '@/users/schemas'

export const authResponseSchema = z.object({
  accessToken: z.string(),
  user: userSchema,
})
