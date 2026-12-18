import { z } from 'zod'
import { PROJECT_MEMBERS_SEARCH_MAX_LENGTH } from '@/projects/constants'
import { memberSchema } from '@/workspaces/schemas'

export const projectMemberSchema = memberSchema.omit({ joinedAt: true })

export const projectMembersQuerySchema = z.object({
  query: z.string().trim().max(PROJECT_MEMBERS_SEARCH_MAX_LENGTH).optional(),
})

export const projectMembersResponseSchema = z.object({
  members: z.array(projectMemberSchema),
})
