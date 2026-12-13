import type { MyTask } from '@atrium/shared'

export interface UseMyTasksBoardDragProps {
  myTasks: readonly MyTask[]
  now: Date
}
