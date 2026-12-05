import type { z } from 'zod'
import type { updateMemberRequestSchema } from '@/workspaces/schemas'

export type UpdateMemberRequest = z.infer<typeof updateMemberRequestSchema>
