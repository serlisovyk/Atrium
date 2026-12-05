import type { z } from 'zod'
import type { memberRoleSchema } from '@/workspaces/schemas'

export type MemberRole = z.infer<typeof memberRoleSchema>
