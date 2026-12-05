import { z } from 'zod'
import { changePasswordRequestSchema } from '@atrium/shared'

export const passwordFormSchema = changePasswordRequestSchema
  .extend({ confirmPassword: z.string().min(1) })
  .refine(({ newPassword, confirmPassword }) => newPassword === confirmPassword, {
    path: ['confirmPassword'],
  })
