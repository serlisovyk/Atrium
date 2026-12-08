import type { z } from 'zod'
import type { updateProjectFormSchema } from '../schemas'

export type UpdateProjectFormValues = z.infer<typeof updateProjectFormSchema>
