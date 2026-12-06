import type { AuditEventType } from '@atrium/shared'

export interface AuditEventInput {
  type: AuditEventType
  actorId: string
  targetId: string
  reason?: string
}
