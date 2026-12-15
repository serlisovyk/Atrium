import type { TrashedTask } from '@atrium/shared'

export interface TrashListProps {
  tasks: readonly TrashedTask[]
  projectKey: string
}
