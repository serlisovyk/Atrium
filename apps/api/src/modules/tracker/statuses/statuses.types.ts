import type { Status, StatusCategory } from '@atrium/shared'
import type { Prisma, SelectQuery } from '@common/prisma'
import type {
  MOVE_TARGET_SELECT,
  NEW_TASK_STATUS_SELECT,
  STATUS_SEED_SELECT,
  STATUS_SELECT,
} from './statuses.constants'

export type MoveTarget = Prisma.StatusGetPayload<
  SelectQuery<typeof MOVE_TARGET_SELECT>
>

export type StatusRow = Prisma.StatusGetPayload<SelectQuery<typeof STATUS_SELECT>>

export type StatusSeed = Prisma.StatusGetPayload<
  SelectQuery<typeof STATUS_SEED_SELECT>
>

export type NewTaskStatusRow = Prisma.StatusGetPayload<
  SelectQuery<typeof NEW_TASK_STATUS_SELECT>
>

export interface StatusCategoryRow {
  category: StatusCategory
}

export interface StatusRankRow {
  rank: string
}

export interface RankedStatusSeed extends StatusSeed {
  rank: string
}

export interface NewTaskStatus {
  statusId: string
  category: StatusCategory
}

export interface RequiredStatusCounts {
  openCount: number
  doneCount: number
  replacement: StatusCategory | null
}

export interface RankedStatus {
  id: string
  rank: string
}

export interface MovePlan {
  rank: string
  renumbered: RankedStatus[]
}

export interface StatusCreatedPayload {
  projectId: string
  status: Status
}

export interface StatusUpdatedPayload extends StatusCreatedPayload {
  isCategoryChanged: boolean
}

export interface StatusMovedPayload extends StatusCreatedPayload {
  afterId: string | null
}

export interface StatusDeletedPayload {
  projectId: string
  statusId: string
  moveTo: string | null
  movedCount: number
}
