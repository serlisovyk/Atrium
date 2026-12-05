import type { z } from 'zod'
import type { languageSchema } from '../schemas'

export type Language = z.infer<typeof languageSchema>
