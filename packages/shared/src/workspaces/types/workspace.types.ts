import type { z } from 'zod'
import type { workspaceSchema } from '@/workspaces/schemas'

export type Workspace = z.infer<typeof workspaceSchema>
