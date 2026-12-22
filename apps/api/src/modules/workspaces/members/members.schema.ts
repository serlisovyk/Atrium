import {
  emailSchema,
  updateMemberRequestSchema,
  workspaceParamsSchema,
} from '@atrium/shared'

export const listMembersToolSchema = workspaceParamsSchema.extend({
  slug: workspaceParamsSchema.shape.slug.describe(
    'Slug of the workspace, as list-my-workspaces answers it',
  ),
})

export const removeMemberToolSchema = listMembersToolSchema.extend({
  email: emailSchema.describe('Email of the member, as list-members answers it'),
})

export const changeMemberRoleToolSchema = removeMemberToolSchema.extend({
  role: updateMemberRequestSchema.shape.role.describe('New role of the member'),
})
