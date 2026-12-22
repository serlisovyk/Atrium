import type { z } from 'zod'
import type { draftBaseSchema } from '../schemas'

export type DraftBase = z.infer<typeof draftBaseSchema>
