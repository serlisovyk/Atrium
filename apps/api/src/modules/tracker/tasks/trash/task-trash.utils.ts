import type { TrashedTask } from '@atrium/shared'
import type { UserSummaryRow } from '@modules/identity/users'
import type { Prisma } from '@common/prisma'
import { toTaskKey } from '../tasks.utils'
import { TRASH_RETENTION_MS } from '../purge/task-purge.constants'
import type { TaskSubtaskCountRow } from '../tasks.types'
import { TRASHED_TASK } from '../active'
import type { TrashedTaskRow } from './task-trash.types'

function toPurgeAt(deletedAt: Date): string {
  const purgeAt = deletedAt.getTime() + TRASH_RETENTION_MS

  return new Date(purgeAt).toISOString()
}

function toSubtaskCounts(rows: readonly TaskSubtaskCountRow[]): Map<string, number> {
  const counts = new Map<string, number>()

  for (const { parentId, count } of rows) {
    if (parentId !== null) counts.set(parentId, count)
  }

  return counts
}

export function toTrashedTasks(
  rows: readonly TrashedTaskRow[],
  projectKey: string,
  people: ReadonlyMap<string, UserSummaryRow>,
  subtaskCounts: readonly TaskSubtaskCountRow[],
): TrashedTask[] {
  const counts = toSubtaskCounts(subtaskCounts)

  const items: TrashedTask[] = []

  for (const row of rows) {
    const { id, number, title, creatorId, deletedAt, deletedById, parent } = row

    if (!deletedAt) continue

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

export function toTrashListWhere(projectId: string): Prisma.TaskWhereInput {
  return { projectId, ...TRASHED_TASK, deletedWithParent: false }
}
