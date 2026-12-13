import type { ReactNode } from 'react'
import type { AuditEvent } from '@atrium/shared'

export interface AuditLogProps {
  events: readonly AuditEvent[] | undefined
  page: number
  pageCount: number
  isPending: boolean
  isError: boolean
  isFiltered: boolean
  filters: ReactNode
  onPageChange: (page: number) => void
  onRetry: () => void
  onReset: () => void
}
