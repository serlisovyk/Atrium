import type { z } from 'zod'
import type {
  memberRoleSchema,
  memberSchema,
  membersResponseSchema,
  updateMemberRequestSchema,
} from '@/workspaces/schemas'

export type MemberRole = z.infer<typeof memberRoleSchema>

export type Member = z.infer<typeof memberSchema>

export type MembersResponse = z.infer<typeof membersResponseSchema>

export type UpdateMemberRequest = z.infer<typeof updateMemberRequestSchema>
