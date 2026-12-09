import { arrayMove } from '@dnd-kit/sortable'
import type { Status } from '@atrium/shared'

export function getColumnAfterId(
  statuses: readonly Status[],
  statusId: string,
  overId: string,
) {
  const from = statuses.findIndex(({ id }) => id === statusId)
  const to = statuses.findIndex(({ id }) => id === overId)

  if (from < 0 || to < 0 || from === to) return

  const reordered = arrayMove([...statuses], from, to)

  return reordered[to - 1]?.id ?? null
}
