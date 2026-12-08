import type { Task } from '@atrium/shared'

export interface TaskDialogContentProps {
  task: Task | undefined
  isPending: boolean
  isFailed: boolean
  onRetry: () => void
}
