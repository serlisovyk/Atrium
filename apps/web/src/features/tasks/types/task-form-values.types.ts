import type { z } from 'zod'
import type { taskFormSchema } from '../schemas'

export type TaskFormValues = z.infer<typeof taskFormSchema>
