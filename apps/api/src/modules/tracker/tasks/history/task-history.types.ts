import type { TaskEventChange } from '@atrium/shared'
import type { Prisma, SelectQuery } from '@common/prisma'
import type { TaskHistoryRow, TaskRow, TaskSnapshotSource } from '../tasks.types'
import type {
  TASK_CHART_EVENT_SELECT,
  TASK_EVENT_FEED_SELECT,
} from './task-history.constants'

export interface TaskEventTarget {
  taskId: string
  actorId: string
}

export type TaskEventInput = TaskEventChange & TaskEventTarget

export type TaskEventFeedRow = Prisma.TaskEventGetPayload<
  SelectQuery<typeof TASK_EVENT_FEED_SELECT>
>

export type TaskChartEventRow = Prisma.TaskEventGetPayload<
  SelectQuery<typeof TASK_CHART_EVENT_SELECT>
>

export interface TaskPriorRow
  extends TaskSnapshotSource, Pick<TaskHistoryRow, 'status'> {}

export interface TaskUpdatedRow extends TaskSnapshotSource, Pick<TaskRow, 'id'> {}
