import type { z } from 'zod'
import type { statusFormSchema } from '../schemas'

export type StatusFormValues = z.infer<typeof statusFormSchema>
