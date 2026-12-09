import type { Label, Member, Status, Task } from '@atrium/shared'

export interface UseBoardDragProps {
  projectKey: string
  statuses: readonly Status[]
  tasks: readonly Task[]
  members: readonly Member[]
  labels: readonly Label[]
  now: Date
}
