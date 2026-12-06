import { z } from 'zod'
import { resetPasswordRequestSchema } from '@atrium/shared'

export const resetPasswordFormSchema = resetPasswordRequestSchema
  .extend({ confirmPassword: z.string().min(1) })
  .refine(({ password, confirmPassword }) => password === confirmPassword, {
    path: ['confirmPassword'],
  })
