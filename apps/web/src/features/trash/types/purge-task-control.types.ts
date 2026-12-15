import type { TrashedTask } from '@atrium/shared'

export interface PurgeTaskControlProps {
  task: TrashedTask
  onConfirm: () => void
}
