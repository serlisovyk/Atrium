import type { z } from 'zod'
import type {
  projectMemberSchema,
  projectMembersQuerySchema,
  projectMembersResponseSchema,
} from '@/projects/schemas'

export type ProjectMember = z.infer<typeof projectMemberSchema>

export type ProjectMembersQuery = z.infer<typeof projectMembersQuerySchema>

export type ProjectMembersResponse = z.infer<typeof projectMembersResponseSchema>
