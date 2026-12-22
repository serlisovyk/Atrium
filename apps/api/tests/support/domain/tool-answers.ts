import { z } from 'zod'
import {
  accountResponseSchema,
  inviteSchema,
  memberResponseSchema,
  projectGuestSchema,
} from '@atrium/shared'

const toolUserSchema = accountResponseSchema.shape.user.omit({ avatarUrl: true })

const toolMemberSchema = memberResponseSchema.shape.member.omit({ avatarUrl: true })

const toolProjectGuestSchema = projectGuestSchema.omit({ avatarUrl: true })

export const toolAccountResponseSchema = z.object({ user: toolUserSchema })

export const toolMemberResponseSchema = z.object({ member: toolMemberSchema })

export const toolMembersResponseSchema = z.object({
  members: z.array(toolMemberSchema),
})

export const toolInviteSchema = inviteSchema.extend({
  createdBy: inviteSchema.shape.createdBy.omit({ avatarUrl: true }),
})

export const toolProjectGuestResponseSchema = z.object({
  guest: toolProjectGuestSchema,
})

export const toolProjectGuestsResponseSchema = z.object({
  guests: z.array(toolProjectGuestSchema),
})
