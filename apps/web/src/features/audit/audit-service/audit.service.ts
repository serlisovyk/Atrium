import { auditEventsResponseSchema } from '@atrium/shared'
import { BaseService } from '@shared/api'
import { API_ROUTES } from '@shared/config'
import type { AuditListRequest } from '../types'

class AuditService extends BaseService {
  listWorkspaceEvents(slug: string, request: AuditListRequest) {
    return this.get(API_ROUTES.workspaceAudit(slug), auditEventsResponseSchema, {
      params: request,
    })
  }

  listAccountEvents(request: AuditListRequest) {
    return this.get(API_ROUTES.ADMIN_AUDIT, auditEventsResponseSchema, {
      params: request,
    })
  }
}

export const auditService = new AuditService()
