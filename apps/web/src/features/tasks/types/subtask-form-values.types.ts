import type { z } from 'zod'
import type { subtaskFormSchema } from '../schemas'

export type SubtaskFormValues = z.infer<typeof subtaskFormSchema>
