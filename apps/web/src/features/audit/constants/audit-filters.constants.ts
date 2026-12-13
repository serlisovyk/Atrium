import type { WorkspaceAuditSearch } from '../types'

export const AUDIT_FILTER_KEYS = ['q', 'type', 'actorId', 'from', 'to'] as const

export const CLEARED_AUDIT_FILTERS: WorkspaceAuditSearch = {
  q: undefined,
  group: undefined,
  actorId: undefined,
  from: undefined,
  to: undefined,
  page: undefined,
}
