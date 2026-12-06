import type { AdminUser, AuditEvent } from '@atrium/shared'
import type { AuditEventRow } from '@modules/audit'
import type { AdminUserRow, UserSummaryRow } from '@modules/users'

export function toAdminUser({
  createdAt,
  bannedAt,
  ...user
}: AdminUserRow): AdminUser {
  return {
    ...user,
    createdAt: createdAt.toISOString(),
    bannedAt: bannedAt?.toISOString() ?? null,
  }
}

export function toAuditEvent(
  { id, type, actorId, targetId, reason, createdAt }: AuditEventRow,
  accounts: Map<string, UserSummaryRow>,
): AuditEvent {
  return {
    id,
    type,
    actor: accounts.get(actorId) ?? null,
    target: accounts.get(targetId) ?? null,
    reason,
    createdAt: createdAt.toISOString(),
  }
}
