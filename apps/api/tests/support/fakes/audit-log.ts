import { Prisma } from '@common/prisma'
import { db, fakePrisma } from '@tests/support/fake-prisma'

const COUNT_MARK = 'count(*)'

const ACCOUNT_SCOPE_MARK = 'workspace_id IS NULL'

export function isCountQuery(query: unknown): boolean {
  return query instanceof Prisma.Sql && query.strings.join('').includes(COUNT_MARK)
}

export function sentSqls(): Prisma.Sql[] {
  return fakePrisma.$queryRaw.mock.calls
    .map(([query]) => query)
    .filter((query) => query instanceof Prisma.Sql)
}

function scopeOf(sql: Prisma.Sql): string | null {
  const { strings, values } = sql

  if (strings.join('').includes(ACCOUNT_SCOPE_MARK)) return null

  return String(values[0])
}

export function toIdRows(ids: string[]) {
  return ids.map((id) => ({ id }))
}

// The audit log reads its ids with raw SQL, which the fake cannot run: this answers
// the stored events of the scope in the query, newest first, cut to its page, and
// ignores every filter (the filters are checked on PostgreSQL, the integration suite).
export function serveAuditLog(): void {
  fakePrisma.$queryRaw.mockImplementation((sql) => {
    if (!(sql instanceof Prisma.Sql)) return Promise.resolve([])

    const events = db.auditEvents
      .filter(({ workspaceId }) => workspaceId === scopeOf(sql))
      .toSorted(
        (left, right) =>
          right.createdAt.getTime() - left.createdAt.getTime() ||
          right.id.localeCompare(left.id),
      )

    if (isCountQuery(sql)) return Promise.resolve([{ total: events.length }])

    const [limit = 0, offset = 0] = sql.values.slice(-2).map(Number)

    return Promise.resolve(
      toIdRows(events.slice(offset, offset + limit).map(({ id }) => id)),
    )
  })
}
