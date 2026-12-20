import type { StatusCategory, TaskEventChange } from '@atrium/shared'
import type { Prisma, SelectQuery } from '@common/prisma'
import type { TaskHistoryRow, TaskRow } from '../tasks.types'
import type {
  TASK_CHART_EVENT_SELECT,
  TASK_EVENT_FEED_SELECT,
  TASK_EVENT_TASK_SELECT,
} from './task-history.constants'

export type TaskSnapshotFields = Pick<
  TaskRow,
  | 'title'
  | 'description'
  | 'statusId'
  | 'assigneeId'
  | 'estimateMinutes'
  | 'points'
  | 'sprintId'
  | 'priority'
  | 'parentId'
>

export interface TaskSnapshotSource
  extends TaskSnapshotFields, Pick<TaskRow, 'dueDate' | 'labels'> {}

export interface TaskSnapshot extends TaskSnapshotFields {
  dueDate: string | null
  labelIds: string[]
  category: StatusCategory
}

export interface TaskEventTarget {
  taskId: string
  actorId: string
}

export type TaskEventInput = TaskEventChange & TaskEventTarget

export type TaskEventFeedRow = Prisma.TaskEventGetPayload<
  SelectQuery<typeof TASK_EVENT_FEED_SELECT>
>

export type TaskEventTaskRow = Prisma.TaskEventGetPayload<
  SelectQuery<typeof TASK_EVENT_TASK_SELECT>
>

export type TaskChartEventRow = Prisma.TaskEventGetPayload<
  SelectQuery<typeof TASK_CHART_EVENT_SELECT>
>

export interface TaskPriorRow
  extends TaskSnapshotSource, Pick<TaskHistoryRow, 'status'> {}

export interface TaskUpdatedRow extends TaskSnapshotSource, Pick<TaskRow, 'id'> {}

export interface TaskWeekCompletion {
  weekStart: string
  completed: number
}

export interface TaskCycleStats {
  tasks: number
  averageSeconds: number | null
  medianSeconds: number | null
}

export interface CompletionTimelineQuery {
  projectId: string
  doneStatusIds: readonly string[]
}

export interface CompletionsQuery extends CompletionTimelineQuery {
  from: string
  timeZone: string
}
