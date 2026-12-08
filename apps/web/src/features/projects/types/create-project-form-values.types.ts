import type { z } from 'zod'
import type { createProjectFormSchema } from '../schemas'

export type CreateProjectFormValues = z.infer<typeof createProjectFormSchema>
