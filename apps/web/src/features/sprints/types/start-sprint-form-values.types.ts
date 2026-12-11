import type { z } from 'zod'
import type { startSprintFormSchema } from '../schemas'

export type StartSprintFormValues = z.infer<typeof startSprintFormSchema>
