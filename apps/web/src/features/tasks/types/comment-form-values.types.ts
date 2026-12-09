import type { z } from 'zod'
import type { commentFormSchema } from '../schemas'

export type CommentFormValues = z.infer<typeof commentFormSchema>
