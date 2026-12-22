import {
  AUDIT_EVENT_TYPE,
  auditEventsWithoutActorQuerySchema,
  createWorkspaceRequestSchema,
  updateWorkspaceRequestSchema,
  workspaceParamsSchema,
} from '@atrium/shared'

export const workspaceToolSchema = workspaceParamsSchema.extend({
  slug: workspaceParamsSchema.shape.slug.describe(
    'Slug of the workspace, as list-my-workspaces answers it',
  ),
})

export const createWorkspaceToolSchema = createWorkspaceRequestSchema.extend({
  name: createWorkspaceRequestSchema.shape.name.describe('Name of the workspace'),
  slug: createWorkspaceRequestSchema.shape.slug.describe(
    'Address part: lowercase Latin letters, digits and hyphens. Leave out to make it from the name',
  ),
})

export const updateWorkspaceToolSchema = workspaceToolSchema.extend({
  changes: updateWorkspaceRequestSchema
    .safeExtend({
      name: updateWorkspaceRequestSchema.shape.name.describe('New name'),
      slug: updateWorkspaceRequestSchema.shape.slug.describe(
        'New slug: the old address of the workspace stops working',
      ),
    })
    .describe('What to change: at least one field'),
})

export const workspaceAuditToolSchema =
  auditEventsWithoutActorQuerySchema.safeExtend({
    slug: workspaceToolSchema.shape.slug,
    page: auditEventsWithoutActorQuerySchema.shape.page.describe(
      'Page of the log, newest events first',
    ),
    pageSize:
      auditEventsWithoutActorQuerySchema.shape.pageSize.describe('Events per page'),
    searchTerm: auditEventsWithoutActorQuerySchema.shape.searchTerm.describe(
      'Part of the name or email of the person who acted or was acted on',
    ),
    type: auditEventsWithoutActorQuerySchema.shape.type.describe(
      `Event types, comma separated: ${Object.values(AUDIT_EVENT_TYPE).join(', ')}`,
    ),
    from: auditEventsWithoutActorQuerySchema.shape.from.describe(
      'First day, as YYYY-MM-DD',
    ),
    to: auditEventsWithoutActorQuerySchema.shape.to.describe(
      'Last day, as YYYY-MM-DD',
    ),
  })
