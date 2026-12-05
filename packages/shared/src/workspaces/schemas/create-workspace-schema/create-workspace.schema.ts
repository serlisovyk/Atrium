import { z } from 'zod'
import {
  WORKSPACE_NAME_MAX_LENGTH,
  WORKSPACE_NAME_MIN_LENGTH,
} from '@/workspaces/constants'
import { slugSchema } from '@/slugs/schemas'

export const createWorkspaceRequestSchema = z.object({
  name: z
    .string()
    .trim()
    .min(WORKSPACE_NAME_MIN_LENGTH)
    .max(WORKSPACE_NAME_MAX_LENGTH),
  slug: slugSchema.optional(),
})
