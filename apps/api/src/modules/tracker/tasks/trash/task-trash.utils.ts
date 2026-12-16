import type { TrashedTask } from '@atrium/shared'
import type { UserSummaryRow } from '@modules/identity/users'
import { toTaskKey } from '../tasks.utils'
import { TRASH_RETENTION_MS } from '../purge/task-purge.constants'
import type { TrashedTaskRow } from '../tasks.types'

function toPurgeAt(deletedAt: Date): string {
  const purgeAt = deletedAt.getTime() + TRASH_RETENTION_MS

  return new Date(purgeAt).toISOString()
}

function isDeletedWithParent({ deletedAt, parent }: TrashedTaskRow): boolean {
  if (!deletedAt || !parent?.deletedAt) return false

  return parent.deletedAt.getTime() === deletedAt.getTime()
}

function countSubtasks(rows: readonly TrashedTaskRow[]): Map<string, number> {
  const counts = new Map<string, number>()

  for (const row of rows) {
    if (row.parentId === null || !isDeletedWithParent(row)) continue

    counts.set(row.parentId, (counts.get(row.parentId) ?? 0) + 1)
  }

  return counts
}

export function toTrashedTasks(
  rows: readonly TrashedTaskRow[],
  projectKey: string,
  people: ReadonlyMap<string, UserSummaryRow>,
): TrashedTask[] {
  const counts = countSubtasks(rows)

  const items: TrashedTask[] = []

  for (const row of rows) {
    const { id, number, title, creatorId, deletedAt, deletedById, parent } = row

    if (!deletedAt || isDeletedWithParent(row)) continue

    items.push({
      id,
      number,
      key: toTaskKey(projectKey, number),
      title,
      deletedAt: deletedAt.toISOString(),
      purgeAt: toPurgeAt(deletedAt),
      deletedBy: deletedById ? (people.get(deletedById) ?? null) : null,
      subtaskCount: counts.get(id) ?? 0,
      creatorId,
      parentKey: parent ? toTaskKey(projectKey, parent.number) : null,
    })
  }

  return items
}
