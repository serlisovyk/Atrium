import type { Status, Task, TaskLink } from '@atrium/shared'
import { PENDING_LINK_ID_PREFIX } from '../../constants'

export function toLinkPreview(
  target: Task | undefined,
  statuses: readonly Status[],
): TaskLink | undefined {
  if (!target) return

  const status = statuses.find(({ id }) => id === target.statusId)

  if (!status) return

  return {
    id: `${PENDING_LINK_ID_PREFIX}${target.id}`,
    key: target.key,
    title: target.title,
    statusCategory: status.category,
  }
}
