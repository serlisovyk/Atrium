import { z } from 'zod'
import { changePasswordRequestSchema, nameSchema } from '@atrium/shared'

export const profileSchema = z.object({ name: nameSchema })

export const passwordFormSchema = changePasswordRequestSchema
  .extend({ confirmPassword: z.string().min(1) })
  .refine(({ newPassword, confirmPassword }) => newPassword === confirmPassword, {
    path: ['confirmPassword'],
  })
