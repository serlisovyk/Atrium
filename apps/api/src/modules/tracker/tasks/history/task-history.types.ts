import type { TaskEventChange } from '@atrium/shared'
import type { Prisma, SelectQuery } from '@common/prisma'
import type { TASK_EVENT_FEED_SELECT } from './task-history.constants'

export type TaskEventInput = TaskEventChange & {
  taskId: string
  actorId: string
}

export type TaskEventFeedRow = Prisma.TaskEventGetPayload<
  SelectQuery<typeof TASK_EVENT_FEED_SELECT>
>
