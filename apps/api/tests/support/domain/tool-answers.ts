import { z } from 'zod'
import {
  accountResponseSchema,
  inviteSchema,
  memberResponseSchema,
  projectGuestSchema,
  projectResponseSchema,
  projectsResponseSchema,
  workspaceResponseSchema,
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

const toolWorkspaceSchema = workspaceResponseSchema.shape.workspace.omit({
  iconUrl: true,
})

const toolProjectSchema = projectResponseSchema.shape.project.omit({ iconUrl: true })

export const toolWorkspaceResponseSchema = z.object({
  workspace: toolWorkspaceSchema,
})

export const toolWorkspacesResponseSchema = z.object({
  workspaces: z.array(toolWorkspaceSchema),
})

export const toolProjectResponseSchema = z.object({ project: toolProjectSchema })

export const toolProjectsResponseSchema = z.object({
  projects: z.array(
    projectsResponseSchema.shape.projects.element.omit({ iconUrl: true }),
  ),
})
