import type { MyTask } from '@atrium/shared'

export interface MyTasksBoardProps {
  myTasks: readonly MyTask[]
  now: Date
}
