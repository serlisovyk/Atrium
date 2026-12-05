import { z } from 'zod'
import { workspaceSchema } from '../workspace-schema'

export const workspacesResponseSchema = z.object({
  workspaces: z.array(workspaceSchema),
})
