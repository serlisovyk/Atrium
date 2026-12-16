import type { Task, TaskFeedItem } from '@atrium/shared'

export interface TaskFeedProps {
  task: Task
  projectKey: string
  isArchived: boolean
}

export interface ScrollToCommentOptions {
  items: readonly TaskFeedItem[] | undefined
  hasOlder: boolean
  isFetchingOlder: boolean
  loadOlder: () => void
}
