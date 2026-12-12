import type { z } from 'zod'
import type { completeSprintFormSchema } from '../schemas'

export type CompleteSprintFormValues = z.infer<typeof completeSprintFormSchema>
