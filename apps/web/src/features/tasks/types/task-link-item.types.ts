import type { TaskLink } from '@atrium/shared'

export interface TaskLinkItemProps {
  item: TaskLink
  canRemove: boolean
  onRemove: (linkId: string) => void
}
