import {
  createInviteRequestSchema,
  inviteParamsSchema,
  pageQuerySchema,
  workspaceParamsSchema,
} from '@atrium/shared'

export const listInvitesToolSchema = pageQuerySchema.extend({
  slug: workspaceParamsSchema.shape.slug.describe(
    'Slug of the workspace, as list-my-workspaces answers it',
  ),
  page: pageQuerySchema.shape.page.describe('Page of the list, newest first'),
  pageSize: pageQuerySchema.shape.pageSize.describe('Invites per page'),
})

export const createInviteToolSchema = createInviteRequestSchema.extend({
  slug: listInvitesToolSchema.shape.slug,
  role: createInviteRequestSchema.shape.role.describe('Role the person joins with'),
  expiresInDays: createInviteRequestSchema.shape.expiresInDays.describe(
    'Days the link stays valid',
  ),
  maxUses: createInviteRequestSchema.shape.maxUses.describe(
    'How many people can join by the link: 1, or null for any number',
  ),
})

export const revokeInviteToolSchema = inviteParamsSchema.extend({
  slug: listInvitesToolSchema.shape.slug,
  id: inviteParamsSchema.shape.id.describe(
    'Id of the invite, as list-invites answers it',
  ),
})
