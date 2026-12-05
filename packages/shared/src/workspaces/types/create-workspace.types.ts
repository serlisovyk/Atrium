import type { z } from 'zod'
import type { createWorkspaceRequestSchema } from '@/workspaces/schemas'

export type CreateWorkspaceRequest = z.infer<typeof createWorkspaceRequestSchema>
