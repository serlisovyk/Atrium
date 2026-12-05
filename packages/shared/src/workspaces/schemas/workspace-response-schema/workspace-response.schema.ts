import { z } from 'zod'
import { workspaceSchema } from '../workspace-schema'

export const workspaceResponseSchema = z.object({
  workspace: workspaceSchema,
})
