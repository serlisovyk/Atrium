import type { z } from 'zod'
import type { templateTaskFormSchema } from '../schemas'

export type TemplateTaskFormValues = z.infer<typeof templateTaskFormSchema>
