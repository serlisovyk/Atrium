import type { AuditEvent } from '@atrium/shared'
import type { RowMotion } from '@shared/hooks'

export interface AuditItemProps {
  event: AuditEvent
  motion?: RowMotion
}
