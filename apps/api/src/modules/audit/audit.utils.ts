import { auditDetailsSchema, type AuditEvent } from '@atrium/shared'
import type { UserSummaryRow } from '@modules/identity/users'
import type { AuditEventRow } from './audit.types'

const nullableDetailsSchema = auditDetailsSchema.nullable()

export function toAuditEvent(
  row: AuditEventRow,
  accounts: Map<string, UserSummaryRow>,
): AuditEvent {
  const { id, type, actorId, targetId, reason, details, createdAt } = row

  const target = targetId ? (accounts.get(targetId) ?? null) : null

  return {
    id,
    type,
    actor: accounts.get(actorId) ?? null,
    target,
    reason,
    details: nullableDetailsSchema.parse(details),
    createdAt: createdAt.toISOString(),
  }
}
