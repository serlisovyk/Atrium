import type { WorkspaceAuditSearch } from '../types'

export const AUDIT_FILTER_KEYS = [
  'searchTerm',
  'type',
  'actorId',
  'from',
  'to',
] as const

export const CLEARED_AUDIT_FILTERS: WorkspaceAuditSearch = {
  searchTerm: undefined,
  group: undefined,
  actorId: undefined,
  from: undefined,
  to: undefined,
  page: undefined,
}
