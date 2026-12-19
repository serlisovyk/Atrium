import { z } from 'zod'
import {
  PROJECT_MEMBERS_PAGE_SIZE_DEFAULT,
  PROJECT_MEMBERS_PAGE_SIZE_MAX,
  PROJECT_MEMBERS_SEARCH_MAX_LENGTH,
} from '@/projects/constants'
import { memberSchema } from '@/workspaces/schemas'

export const projectMemberSchema = memberSchema.omit({ joinedAt: true })

export const projectMembersQuerySchema = z.object({
  query: z.string().trim().max(PROJECT_MEMBERS_SEARCH_MAX_LENGTH).optional(),
  cursor: z.uuid().optional(),
  pageSize: z.coerce
    .number()
    .int()
    .min(1)
    .max(PROJECT_MEMBERS_PAGE_SIZE_MAX)
    .default(PROJECT_MEMBERS_PAGE_SIZE_DEFAULT),
})

export const projectMembersResponseSchema = z.object({
  members: z.array(projectMemberSchema),
  nextCursor: z.uuid().nullable(),
})
