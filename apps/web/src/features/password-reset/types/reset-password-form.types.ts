import type { z } from 'zod'
import type { resetPasswordFormSchema } from '../schemas'

export type ResetPasswordFormValues = z.infer<typeof resetPasswordFormSchema>

export interface ResetPasswordFormProps {
  token: string
}
