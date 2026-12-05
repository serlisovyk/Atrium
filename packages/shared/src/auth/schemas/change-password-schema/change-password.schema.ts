import { z } from 'zod'
import { passwordSchema } from '../password-schema'

export const changePasswordRequestSchema = z.object({
  currentPassword: passwordSchema,
  newPassword: passwordSchema,
})
