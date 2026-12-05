import type { z } from 'zod'
import type { transferWorkspaceRequestSchema } from '@/workspaces/schemas'

export type TransferWorkspaceRequest = z.infer<typeof transferWorkspaceRequestSchema>
