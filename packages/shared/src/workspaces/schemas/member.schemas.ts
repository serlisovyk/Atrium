import { z } from 'zod'
import { MEMBER_ROLES } from '@/workspaces/constants'
import { workspaceRoleSchema } from './workspace.schemas'

export const memberRoleSchema = z.enum(MEMBER_ROLES)

export const memberSchema = z.object({
  userId: z.uuid(),
  name: z.string(),
  email: z.email(),
  role: workspaceRoleSchema,
  joinedAt: z.iso.datetime(),
})

export const memberParamsSchema = z.object({ userId: z.uuid() })

export const memberResponseSchema = z.object({ member: memberSchema })

export const membersResponseSchema = z.object({ members: z.array(memberSchema) })

export const updateMemberRequestSchema = z.object({ role: memberRoleSchema })
