import type { Status, Task } from '@atrium/shared'
import { getOpenStatusIds } from '../get-open-status-ids'

export function countOpenTasks(tasks: readonly Task[], statuses: readonly Status[]) {
  const openStatusIds = getOpenStatusIds(statuses)

  const openTasks = tasks.filter(({ statusId }) => openStatusIds.includes(statusId))

  return openTasks.length
}
