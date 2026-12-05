import type { z } from 'zod'
import type { membersResponseSchema } from '@/workspaces/schemas'

export type MembersResponse = z.infer<typeof membersResponseSchema>
