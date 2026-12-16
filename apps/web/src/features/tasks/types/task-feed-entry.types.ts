import type { TaskFeedItem } from '@atrium/shared'
import type { TaskFeedProps } from './task-feed.types'

export interface TaskFeedEntryProps extends TaskFeedProps {
  item: TaskFeedItem
  isHighlighted: boolean
}
