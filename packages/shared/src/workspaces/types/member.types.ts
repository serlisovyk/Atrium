import type { z } from 'zod'
import type { memberSchema } from '@/workspaces/schemas'

export type Member = z.infer<typeof memberSchema>
