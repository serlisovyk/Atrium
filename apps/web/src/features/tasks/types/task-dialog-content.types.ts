import type { Task } from '@atrium/shared'

export interface TaskDialogContentProps {
  task: Task | undefined
  projectKey: string
  isArchived: boolean
  hasSprints: boolean
  isPending: boolean
  isFailed: boolean
  onRetry: () => void
}
