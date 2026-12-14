import type { AuditDetails, AuditEventType } from '@atrium/shared'
import type { Prisma, SelectQuery } from '@common/prisma'
import type { AUDIT_EVENT_SELECT } from './audit.constants'

export interface AuditEventInput {
  type: AuditEventType
  actorId: string
  targetId?: string
  workspaceId?: string
  reason?: string
  details?: AuditDetails
}

export interface AuditScope {
  workspaceId: string | null
}

export type AuditEventRow = Prisma.AuditEventGetPayload<
  SelectQuery<typeof AUDIT_EVENT_SELECT>
>

export interface AuditEventPage {
  ids: string[]
  total: number
}

export interface AuditEventIdRow {
  id: string
}

export interface AuditEventCountRow {
  total: number
}
