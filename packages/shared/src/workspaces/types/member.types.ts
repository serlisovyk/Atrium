import type { z } from 'zod'
import type {
  memberRoleSchema,
  memberSchema,
  memberResponseSchema,
  membersResponseSchema,
  updateMemberRequestSchema,
} from '@/workspaces/schemas'

export type MemberRole = z.infer<typeof memberRoleSchema>

export type Member = z.infer<typeof memberSchema>

export type MemberResponse = z.infer<typeof memberResponseSchema>

export type MembersResponse = z.infer<typeof membersResponseSchema>

export type UpdateMemberRequest = z.infer<typeof updateMemberRequestSchema>
