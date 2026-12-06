import { auditEventsResponseSchema } from '@atrium/shared'
import { BaseService } from '@shared/api'
import { API_ROUTES } from '@shared/config'

class AuditService extends BaseService {
  listWorkspaceEvents(slug: string, page: number, pageSize?: number) {
    return this.get(API_ROUTES.workspaceAudit(slug), auditEventsResponseSchema, {
      params: { page, pageSize },
    })
  }

  listAccountEvents(page: number) {
    return this.get(API_ROUTES.ADMIN_AUDIT, auditEventsResponseSchema, {
      params: { page },
    })
  }
}

export const auditService = new AuditService()
