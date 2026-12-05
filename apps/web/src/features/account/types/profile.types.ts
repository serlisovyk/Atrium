import type { z } from 'zod'
import type { profileSchema } from '../schemas'

export type ProfileValues = z.infer<typeof profileSchema>

export interface ProfileFormProps {
  name: string
}
