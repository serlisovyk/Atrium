import type { AuditEvent } from '@atrium/shared'

export interface AuditListProps {
  events: readonly AuditEvent[]
}
