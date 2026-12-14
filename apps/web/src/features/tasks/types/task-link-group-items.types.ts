import type { TaskLink, TaskLinkGroup } from '@atrium/shared'

export interface TaskLinkGroupItems {
  group: TaskLinkGroup
  items: readonly TaskLink[]
}
