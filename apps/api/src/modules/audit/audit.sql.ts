import type { AuditEventsQuery } from '@atrium/shared'
import { Prisma } from '@common/prisma'
import { addDays } from '@shared/utils'
import { toContainsPattern } from './audit.utils'
import { CONDITION_SEPARATOR } from './audit.constants'
import type { AuditScope } from './audit.types'

function toScopeCondition(scope: AuditScope): Prisma.Sql {
  const { workspaceId } = scope

  if (workspaceId === null) return Prisma.sql`workspace_id IS NULL`

  return Prisma.sql`workspace_id = ${workspaceId}::uuid`
}

function toTextCondition(text: string, accountIds: string[]): Prisma.Sql {
  return Prisma.sql`(
    actor_id = ANY(${accountIds}::uuid[])
    OR target_id = ANY(${accountIds}::uuid[])
    OR details::text ILIKE ${toContainsPattern(text)}
  )`
}

export function toAuditConditions(
  scope: AuditScope,
  query: AuditEventsQuery,
  accountIds: string[],
): Prisma.Sql {
  const { searchTerm, type, actorId, from, to } = query

  const conditions = [toScopeCondition(scope)]

  if (type) conditions.push(Prisma.sql`type = ANY(${type}::audit_event_type[])`)

  if (actorId) conditions.push(Prisma.sql`actor_id = ${actorId}::uuid`)

  if (from) conditions.push(Prisma.sql`created_at >= ${new Date(from)}`)

  if (to) conditions.push(Prisma.sql`created_at < ${new Date(addDays(to, 1))}`)

  if (searchTerm !== undefined) {
    conditions.push(toTextCondition(searchTerm, accountIds))
  }

  return Prisma.join(conditions, CONDITION_SEPARATOR)
}

export function auditEventIdsQuery(
  conditions: Prisma.Sql,
  page: number,
  pageSize: number,
): Prisma.Sql {
  return Prisma.sql`
    SELECT id
    FROM audit_events
    WHERE ${conditions}
    ORDER BY created_at DESC, id DESC
    LIMIT ${pageSize}
    OFFSET ${(page - 1) * pageSize}
  `
}

export function auditEventCountQuery(conditions: Prisma.Sql): Prisma.Sql {
  return Prisma.sql`
    SELECT count(*)::int AS total
    FROM audit_events
    WHERE ${conditions}
  `
}
