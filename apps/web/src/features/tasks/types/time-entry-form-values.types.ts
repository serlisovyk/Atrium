import type { z } from 'zod'
import type { timeEntryFormSchema } from '../schemas'

export type TimeEntryFormValues = z.infer<typeof timeEntryFormSchema>
