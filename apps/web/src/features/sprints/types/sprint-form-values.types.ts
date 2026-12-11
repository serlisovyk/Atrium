import type { z } from 'zod'
import type { sprintFormSchema } from '../schemas'

export type SprintFormValues = z.infer<typeof sprintFormSchema>
