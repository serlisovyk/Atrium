import { AUDIT_FILTER_KEYS } from '../../constants'
import type { AuditListRequest } from '../../types'

export function hasAuditFilters(request: AuditListRequest) {
  return AUDIT_FILTER_KEYS.some((key) => request[key] !== undefined)
}
