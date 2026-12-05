import { z } from 'zod'
import { memberRoleSchema } from '@/workspaces/schemas'

export const invitePreviewResponseSchema = z.object({
  workspaceName: z.string(),
  role: memberRoleSchema,
})
