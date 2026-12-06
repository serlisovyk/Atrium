import type { AuditEvent } from '@atrium/shared'

export interface AuditLogProps {
  events: readonly AuditEvent[] | undefined
  page: number
  pageCount: number
  isPending: boolean
  isError: boolean
  onPageChange: (page: number) => void
  onRetry: () => void
}
