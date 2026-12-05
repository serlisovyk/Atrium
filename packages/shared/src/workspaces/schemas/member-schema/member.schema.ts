import { z } from 'zod'
import { workspaceRoleSchema } from '../workspace-role-schema'

export const memberSchema = z.object({
  userId: z.uuid(),
  name: z.string(),
  email: z.email(),
  role: workspaceRoleSchema,
  joinedAt: z.iso.datetime(),
})
