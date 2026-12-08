import type { z } from 'zod'
import type { createTaskFormSchema } from '../schemas'

export type CreateTaskFormValues = z.infer<typeof createTaskFormSchema>
