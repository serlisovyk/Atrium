import type { z } from 'zod'
import type { labelFormSchema } from '../schemas'

export type LabelFormValues = z.infer<typeof labelFormSchema>
