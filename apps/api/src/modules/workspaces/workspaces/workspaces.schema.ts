import {
  AUDIT_EVENT_TYPE,
  auditEventsWithoutActorQuerySchema,
  workspaceParamsSchema,
} from '@atrium/shared'

export const workspaceToolSchema = workspaceParamsSchema.extend({
  slug: workspaceParamsSchema.shape.slug.describe(
    'Slug of the workspace, as list-my-workspaces answers it',
  ),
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
