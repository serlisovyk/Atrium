import { z } from 'zod'
import { slugSchema } from '@/slugs/schemas'
import { workspaceRoleSchema } from '../workspace-role-schema'

export const workspaceSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  slug: slugSchema,
  role: workspaceRoleSchema,
  createdAt: z.iso.datetime(),
})
