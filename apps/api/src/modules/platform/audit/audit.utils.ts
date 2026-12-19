import { auditDetailsSchema, type AuditEvent } from '@atrium/shared'
import type { UserSummaryRow } from '@modules/identity/users'
import { escapeLikeText } from '@shared/utils'
import type { AuditEventRow } from './audit.types'

const nullableDetailsSchema = auditDetailsSchema.nullable()

function findAccount(
  accounts: Map<string, UserSummaryRow>,
  accountId: string | null,
): UserSummaryRow | null {
  if (!accountId) return null

  return accounts.get(accountId) ?? null
}

export function toAuditEvent(
  row: AuditEventRow,
  accounts: Map<string, UserSummaryRow>,
): AuditEvent {
  const { id, type, actorId, targetId, reason, details, createdAt } = row

  const actor = findAccount(accounts, actorId)

  const target = findAccount(accounts, targetId)

  return {
    id,
    type,
    actor,
    target,
    reason,
    details: nullableDetailsSchema.parse(details),
    createdAt: createdAt.toISOString(),
  }
}

export function toContainsPattern(text: string): string {
  return `%${escapeLikeText(text)}%`
}
