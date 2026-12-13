import type { WorkspaceAuditSearch } from './audit-search.types'

export interface AuditSearchOptions {
  isReplace?: boolean
  isScrollReset?: boolean
}

export type AuditSearchChange = (
  changes: WorkspaceAuditSearch,
  options?: AuditSearchOptions,
) => void
