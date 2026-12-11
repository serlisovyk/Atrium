import type { TaskEventChange } from '@atrium/shared'
import type { Prisma, SelectQuery } from '@common/prisma'
import type { TaskHistoryRow, TaskRow, TaskSnapshotSource } from '../tasks.types'
import type { TASK_EVENT_FEED_SELECT } from './task-history.constants'

export type TaskEventInput = TaskEventChange & {
  taskId: string
  actorId: string
}

export type TaskEventFeedRow = Prisma.TaskEventGetPayload<
  SelectQuery<typeof TASK_EVENT_FEED_SELECT>
>

export type TaskPriorRow = TaskSnapshotSource & Pick<TaskHistoryRow, 'status'>

export type TaskUpdatedRow = TaskSnapshotSource & Pick<TaskRow, 'id'>
