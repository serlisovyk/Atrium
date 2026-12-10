import type { TaskEventChange } from '@atrium/shared'

export type TaskEventInput = TaskEventChange & {
  taskId: string
  actorId: string
}
