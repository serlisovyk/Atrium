import { vi } from 'vitest'
import { db } from './store'

interface RawStatement {
  sql: string
  values: unknown[]
}

export function isRawStatement(query: unknown): query is RawStatement {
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

function applyReminderMark({ sql, values }: RawStatement): number {
  const [ids, day] = values

  const isDueSoon = sql.includes('due_soon_reminded_for')

  const mark = isDueSoon ? 'dueSoonRemindedFor' : 'overdueRemindedFor'

  let count = 0

  for (const task of db.tasks) {
    const { dueDate } = task

    if (!Array.isArray(ids) || !ids.includes(task.id) || !dueDate) continue

    const isDue = isDueSoon ? +dueDate === Number(day) : +dueDate < Number(day)

    if (!isDue) continue

    task[mark] = dueDate
    count += 1
  }

  return count
}

function applyTimerDelete({ values }: RawStatement): { id: string }[] {
  const [ids] = values

  if (!Array.isArray(ids)) return []

  const deletedTimers = db.taskTimers.filter(({ id }) => ids.includes(id))

  db.taskTimers.splice(
    0,
    db.taskTimers.length,
    ...db.taskTimers.filter(({ id }) => !ids.includes(id)),
  )

  return deletedTimers.map(({ id }) => ({ id }))
}

function applyAvatarLock({ values }: RawStatement): unknown[] {
  return db.users
    .filter(({ id }) => id === values[0])
    .map(({ avatarFileId }) => ({ avatarFileId }))
}

function applyIconLock({ sql, values }: RawStatement): unknown[] {
  const rows = sql.includes('"projects"') ? db.projects : db.workspaces

  return rows
    .filter(({ id }) => id === values[0])
    .map(({ iconFileId }) => ({ iconFileId }))
}

function applyTaskLock({ values }: RawStatement): { id: string }[] {
  const [projectId, number] = values

  return db.tasks
    .filter(
      (task) =>
        task.projectId === projectId && task.number === number && !task.deletedAt,
    )
    .map(({ id }) => ({ id }))
}

function applyUserLock({ values }: RawStatement): { id: string }[] {
  return db.users.filter(({ id }) => id === values[0]).map(({ id }) => ({ id }))
}

function applyMembershipLock({ values }: RawStatement): unknown[] {
  return db.memberships
    .filter(({ userId }) => userId === values[0])
    .map(({ workspaceId, role }) => ({ workspaceId, role }))
}

function applyWorkspaceLock({ values }: RawStatement): unknown[] {
  const [ids] = values

  if (!Array.isArray(ids)) return []

  return db.workspaces
    .filter(({ id }) => ids.includes(id))
    .map(({ id, name, slug }) => ({ id, name, slug }))
}

function applyRawQuery(query: unknown): unknown[] {
  if (isRawStatement(query) && query.sql.includes('FROM "users" WHERE')) {
    return query.sql.includes('"avatar_file_id"')
      ? applyAvatarLock(query)
      : applyUserLock(query)
  }

  if (isRawStatement(query) && query.sql.includes('FROM "memberships"')) {
    return applyMembershipLock(query)
  }

  if (isRawStatement(query) && query.sql.includes('SELECT "id", "name", "slug"')) {
    return applyWorkspaceLock(query)
  }

  if (isRawStatement(query) && query.sql.includes('"icon_file_id"')) {
    return applyIconLock(query)
  }

  if (isRawStatement(query) && query.sql.includes('FOR NO KEY UPDATE')) {
    return applyTaskLock(query)
  }

  if (isRawStatement(query) && query.sql.includes('DELETE FROM task_timers')) {
    return applyTimerDelete(query)
  }

  return []
}

export const queryRaw = vi.fn<(query?: unknown) => Promise<unknown[]>>((query) =>
  Promise.resolve(applyRawQuery(query)),
)

function applyStatement(statement: RawStatement): number {
  if (statement.sql.includes('reminded_for')) return applyReminderMark(statement)

  return applyRankUpdate(statement)
}

export const executeRaw = vi.fn((statement: RawStatement) =>
  Promise.resolve(applyStatement(statement)),
)
