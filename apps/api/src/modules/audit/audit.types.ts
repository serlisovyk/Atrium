import type { AuditEventType } from '@atrium/shared'
import type { Prisma, SelectQuery } from '@common/prisma'
import type { AUDIT_EVENT_SELECT } from './audit.constants'

export interface AuditEventInput {
  type: AuditEventType
  actorId: string
  targetId: string
  reason?: string
}

export type AuditEventRow = Prisma.AuditEventGetPayload<
  SelectQuery<typeof AUDIT_EVENT_SELECT>
>

export interface AuditEventPage {
  rows: AuditEventRow[]
  total: number
}
