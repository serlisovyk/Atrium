import type { z } from 'zod'
import type { draftSchema } from '../schemas'

export type Draft = z.infer<typeof draftSchema>
