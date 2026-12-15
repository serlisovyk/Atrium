import type { TaskLinkType } from '@atrium/shared'
import type { Prisma, SelectQuery } from '@common/prisma'
import type { TASK_LINK_SELECT, TASK_LINK_VIEW_SELECT } from './task-links.constants'

export type TaskLinkRow = Prisma.TaskLinkGetPayload<
  SelectQuery<typeof TASK_LINK_SELECT>
>

export type TaskLinkViewRow = Prisma.TaskLinkGetPayload<
  SelectQuery<typeof TASK_LINK_VIEW_SELECT>
>

export interface TaskLinkTargetRow {
  toTaskId: string
}

export interface NewTaskLink {
  type: TaskLinkType
  sourceTaskId: string
  targetTaskId: string
  createdById: string
}

export interface NewTaskLinkData extends TaskLinkEnds {
  type: TaskLinkType
  createdById: string
}

export interface TaskPathRow {
  isReachable: boolean
}

export interface TaskLinkEnds {
  fromTaskId: string
  toTaskId: string
}
