import type { TaskLink, TaskLinkGroup } from '@atrium/shared'

export interface TaskLinkListProps {
  group: TaskLinkGroup
  items: readonly TaskLink[]
  canRemove: boolean
  onRemove: (linkId: string) => void
}
