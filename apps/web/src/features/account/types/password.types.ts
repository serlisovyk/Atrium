import type { z } from 'zod'
import type { passwordFormSchema } from '../schemas'

export type PasswordFormValues = z.infer<typeof passwordFormSchema>

export interface PasswordFormProps {
  onChanged: () => void
}
