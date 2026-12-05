import type { z } from 'zod'
import type { workspacesResponseSchema } from '@/workspaces/schemas'

export type WorkspacesResponse = z.infer<typeof workspacesResponseSchema>
