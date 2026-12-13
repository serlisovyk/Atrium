import type { AuditSearch } from './audit-search.types'

export interface AuditSearchOptions {
  isReplace?: boolean
  isScrollReset?: boolean
}

export type AuditSearchChange = (
  changes: AuditSearch,
  options?: AuditSearchOptions,
) => void
