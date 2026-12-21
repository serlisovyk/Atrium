import { vi } from 'vitest'
import { db } from './store'

interface RawStatement {
  sql: string
  values: unknown[]
}

function isRawStatement(query: unknown): query is RawStatement {
  return (
    typeof query === 'object' &&
    query !== null &&
    'sql' in query &&
    typeof query.sql === 'string' &&
    'values' in query &&
    Array.isArray(query.values)
  )
}

function applyRankUpdate({ sql, values }: RawStatement): number {
  const [projectId] = values.slice(-1)

  const ranks = new Map<unknown, string>()

  for (let index = 0; index < values.length - 1; index += 2) {
    ranks.set(values[index], String(values[index + 1]))
  }

  const rows: {
    id: string
    projectId: string
    rank: string
    deletedAt?: Date | null
  }[] = sql.includes('UPDATE tasks') ? db.tasks : db.statuses

  let count = 0

  for (const row of rows) {
    const rank = ranks.get(row.id)

    if (rank === undefined || row.projectId !== projectId || row.deletedAt) continue

    row.rank = rank
    count += 1
  }

  return count
}

function applyTimerDelete({ values }: RawStatement): { id: string }[] {
  const [ids] = values

  if (!Array.isArray(ids)) return []

  const deleted = db.taskTimers.filter(({ id }) => ids.includes(id))

  db.taskTimers.splice(
    0,
    db.taskTimers.length,
    ...db.taskTimers.filter(({ id }) => !ids.includes(id)),
  )

  return deleted.map(({ id }) => ({ id }))
}

function applyRawQuery(query: unknown): unknown[] {
  if (isRawStatement(query) && query.sql.includes('DELETE FROM task_timers')) {
    return applyTimerDelete(query)
  }

  return []
}

export const queryRaw = vi.fn<(query?: unknown) => Promise<unknown[]>>((query) =>
  Promise.resolve(applyRawQuery(query)),
)

export const executeRaw = vi.fn((statement: RawStatement) =>
  Promise.resolve(applyRankUpdate(statement)),
)
