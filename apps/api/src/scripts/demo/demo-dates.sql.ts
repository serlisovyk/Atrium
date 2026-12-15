import { Prisma } from '@common/prisma'
import type { DemoShiftScope, DemoShiftTarget, DemoWindow } from './demo.types'

export function allowAuditUpdates(): Prisma.Sql {
  return Prisma.sql`SET LOCAL session_replication_role = replica`
}

function selectScopeIds(
  scope: DemoShiftScope,
  workspaceIds: readonly string[],
): Prisma.Sql {
  const ids = [...workspaceIds]

  switch (scope) {
    case 'workspace':
      return Prisma.sql`SELECT unnest(${ids}::uuid[])`
    case 'project':
      return Prisma.sql`
        SELECT project.id FROM projects project
        WHERE project.workspace_id = ANY(${ids}::uuid[])`
    case 'task':
      return Prisma.sql`
        SELECT task.id FROM tasks task
        JOIN projects project ON project.id = task.project_id
        WHERE project.workspace_id = ANY(${ids}::uuid[])`
    default:
      throw new Error(`Unknown scope ${String(scope)}`)
  }
}

export function updateShiftedColumn(
  target: DemoShiftTarget,
  column: string,
  workspaceIds: readonly string[],
  windows: readonly DemoWindow[],
): Prisma.Sql {
  const starts = windows.map(({ start }) => start.toISOString())
  const ends = windows.map(({ end }) => end.toISOString())
  const virtuals = windows.map(({ virtual }) => virtual.toISOString())

  const table = Prisma.raw(target.table)
  const field = Prisma.raw(column)
  const scopeField = Prisma.raw(target.scopeColumn)

  return Prisma.sql`
    UPDATE ${table} AS target
    SET ${field} = span.virtual_at + (target.${field} - span.real_start)
    FROM unnest(
      ${starts}::timestamptz[],
      ${ends}::timestamptz[],
      ${virtuals}::timestamptz[]
    ) AS span(real_start, real_end, virtual_at)
    WHERE target.${field} >= span.real_start
      AND target.${field} < span.real_end
      AND target.${scopeField} IN (${selectScopeIds(target.scope, workspaceIds)})`
}
