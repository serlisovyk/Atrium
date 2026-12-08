import type { z } from 'zod'
import type { deleteStatusFormSchema } from '../schemas'

export type DeleteStatusFormValues = z.infer<typeof deleteStatusFormSchema>
