import type { z } from 'zod'
import type { burndownStateSchema } from '../schemas'

export type BurndownState = z.infer<typeof burndownStateSchema>
