import type { Sprint, Task } from '@atrium/shared'

export interface BacklogGroup {
  sprint: Sprint | null
  tasks: Task[]
  points: number
  openCount: number
}
