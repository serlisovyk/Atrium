import type { z } from 'zod'
import type { Task, TaskPriority } from '@atrium/shared'
import type { Prisma, SelectQuery } from '@common/prisma'
import type {
  createTaskToolSchema,
  listTasksToolSchema,
  moveTaskToolSchema,
  taskToolSchema,
  updateTaskToolSchema,
} from './tasks.schema'
import type {
  RANKED_TASK_SELECT,
  SUBTASK_LINK_SELECT,
  TASK_ACCESS_SELECT,
  TASK_CHART_SELECT,
  TASK_HISTORY_SELECT,
  TASK_NOTIFICATION_SELECT,
  TASK_REF_SELECT,
  TASK_REPORT_SELECT,
  ASSIGNED_TASK_SELECT,
  TASK_SELECT,
  TASK_ID_SELECT,
  TASK_SPRINT_SELECT,
  TASK_PARENT_SELECT,
} from './tasks.constants'

export type ListTasksToolInput = z.infer<typeof listTasksToolSchema>

export type TaskToolInput = z.infer<typeof taskToolSchema>

export type CreateTaskToolInput = z.infer<typeof createTaskToolSchema>

export type UpdateTaskToolInput = z.infer<typeof updateTaskToolSchema>

export type MoveTaskToolInput = z.infer<typeof moveTaskToolSchema>

export type TaskRow = Prisma.TaskGetPayload<SelectQuery<typeof TASK_SELECT>>

export type AssignedTaskRow = Prisma.TaskGetPayload<
  SelectQuery<typeof ASSIGNED_TASK_SELECT>
>

export interface KeyedTaskRow {
  key: string
  row: TaskRow
}

export type TaskAccessRow = Prisma.TaskGetPayload<
  SelectQuery<typeof TASK_ACCESS_SELECT>
>

export type TaskNotificationRow = Prisma.TaskGetPayload<
  SelectQuery<typeof TASK_NOTIFICATION_SELECT>
>

export type TaskRefRow = Prisma.TaskGetPayload<SelectQuery<typeof TASK_REF_SELECT>>

export type TaskHistoryRow = Prisma.TaskGetPayload<
  SelectQuery<typeof TASK_HISTORY_SELECT>
>

export type TaskChartRow = Prisma.TaskGetPayload<
  SelectQuery<typeof TASK_CHART_SELECT>
>

export type TaskReportRow = Prisma.TaskGetPayload<
  SelectQuery<typeof TASK_REPORT_SELECT>
>

export type SubtaskLinkRow = Prisma.TaskGetPayload<
  SelectQuery<typeof SUBTASK_LINK_SELECT>
>

export type RankedTask = Prisma.TaskGetPayload<
  SelectQuery<typeof RANKED_TASK_SELECT>
>

export interface TaskKeyParts {
  projectKey: string
  number: number
}

export interface TaskTarget {
  id: string
  projectId: string
  projectKey: string
}

export interface TaskMovePlan {
  rank: string
  renumbered: RankedTask[]
}

export type SubtaskProgress = Task['subtaskProgress']

export type TaskSpent = Pick<Task, 'spentMinutes' | 'spentWithSubtasksMinutes'>

export interface TaskExtras {
  progress: ReadonlyMap<string, SubtaskProgress>
  spent: ReadonlyMap<string, TaskSpent>
  blockedIds: ReadonlySet<string>
}

export interface TaskListScope {
  projectId: string
  key: string
  userId: string
}

export interface FeedCursor {
  createdAt: Date
  id: string
}

export type OlderThanWhere = Prisma.TaskEventWhereInput &
  Prisma.TaskCommentWhereInput

export interface WeekRange {
  start: Date
  end: Date
}

export interface TaskPagination {
  skip?: number
  take?: number
}

export interface TaskStatusCount {
  statusId: string
  count: number
}

export interface TaskPriorityCount {
  priority: TaskPriority
  count: number
}

export interface TaskLoadRange {
  today: string
  closedFrom: Date
  closedTo: Date
}

export interface TaskAssigneeLoad {
  assigneeId: string | null
  openTasks: number
  openEstimateMinutes: number
  overdueTasks: number
  closedTasks: number
}

export interface TaskAssigneeCountRow {
  assigneeId: string | null
  count: number
}

export interface TaskAssigneeOpenRow extends TaskAssigneeCountRow {
  estimateMinutes: number
}

export interface AssigneeGroups {
  open: TaskAssigneeOpenRow[]
  overdue: TaskAssigneeCountRow[]
  closed: TaskAssigneeCountRow[]
}

export type NewTask = Prisma.TaskUncheckedCreateInput

export type TaskChanges = Prisma.TaskUncheckedUpdateManyInput

export interface TaskDeletion {
  deletedAt: Date
  deletedById: string
}

export interface TaskSubtaskCountRow {
  parentId: string | null
  count: number
}

export type TaskIdRow = Prisma.TaskGetPayload<SelectQuery<typeof TASK_ID_SELECT>>

export type TaskSprintRow = Prisma.TaskGetPayload<
  SelectQuery<typeof TASK_SPRINT_SELECT>
>

export type TaskParentRow = Prisma.TaskGetPayload<
  SelectQuery<typeof TASK_PARENT_SELECT>
>

export interface TaskParentsPayload {
  projectId: string
  key: string
  parentIds: string[]
}

export interface TaskCreatedPayload extends TaskParentsPayload {
  task: Task
}

export interface TaskPriorPayload {
  actorId: string
  priorStatusId: string
  priorAssigneeId: string | null
}

export interface TaskUpdatedPayload extends TaskCreatedPayload, TaskPriorPayload {
  movedSubtasks: number
}

export interface TaskMovedPayload extends TaskCreatedPayload, TaskPriorPayload {
  beforeId: string | null
  afterId: string | null
}

export interface TaskRestoredPayload extends TaskCreatedPayload {
  subtaskCount: number
}

export interface TaskPurgedPayload {
  projectId: string
}

export interface TaskDeletedPayload extends TaskParentsPayload {
  taskId: string
  subtaskIds: string[]
}

export interface TaskEndRef {
  projectId: string
  key: string
  taskId: string
}

export interface TaskLinkedPayload {
  source: TaskEndRef
  target: TaskEndRef
}

export interface TaskLabelRef {
  labelId: string
}
