import type { z } from 'zod'
import type { updateWorkspaceRequestSchema } from '@/workspaces/schemas'

export type UpdateWorkspaceRequest = z.infer<typeof updateWorkspaceRequestSchema>
