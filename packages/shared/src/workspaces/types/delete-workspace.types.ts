import type { z } from 'zod'
import type { deleteWorkspaceRequestSchema } from '@/workspaces/schemas'

export type DeleteWorkspaceRequest = z.infer<typeof deleteWorkspaceRequestSchema>
