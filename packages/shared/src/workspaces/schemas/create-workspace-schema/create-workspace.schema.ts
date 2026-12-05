import { z } from 'zod'
import { slugSchema } from '@/slugs/schemas'
import { workspaceNameSchema } from '../workspace-name-schema'

export const createWorkspaceRequestSchema = z.object({
  name: workspaceNameSchema,
  slug: slugSchema.optional(),
})
