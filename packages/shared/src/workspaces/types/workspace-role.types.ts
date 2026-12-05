import type { z } from 'zod'
import type { workspaceRoleSchema } from '@/workspaces/schemas'

export type WorkspaceRole = z.infer<typeof workspaceRoleSchema>
