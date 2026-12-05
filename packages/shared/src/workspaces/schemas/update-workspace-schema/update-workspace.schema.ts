import { z } from 'zod'
import { slugSchema } from '@/slugs/schemas'
import { workspaceNameSchema } from '../workspace-name-schema'

export const updateWorkspaceRequestSchema = z
  .object({
    name: workspaceNameSchema.optional(),
    slug: slugSchema.optional(),
  })
  .refine(({ name, slug }) => name !== undefined || slug !== undefined)
