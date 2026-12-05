import { changePasswordRequestSchema } from '@atrium/shared'
import { z } from 'zod'

export const passwordFormSchema = changePasswordRequestSchema
  .extend({ confirmPassword: z.string().min(1) })
  .refine(({ newPassword, confirmPassword }) => newPassword === confirmPassword, {
    path: ['confirmPassword'],
  })
