import type { z } from 'zod'
import type { taskTemplateFormSchema } from '../schemas'

export type TaskTemplateFormValues = z.infer<typeof taskTemplateFormSchema>
