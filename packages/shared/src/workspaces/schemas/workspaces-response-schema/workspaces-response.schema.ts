import { z } from 'zod'
import { slugSchema } from '@/slugs/schemas'
import { workspaceSchema } from '../workspace-schema'

export const workspacesResponseSchema = z.object({
  workspaces: z.array(workspaceSchema),
  lastWorkspaceSlug: slugSchema.nullable(),
})
