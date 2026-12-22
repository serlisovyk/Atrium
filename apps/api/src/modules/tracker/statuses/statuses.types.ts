import type { z } from 'zod'
import type { Status, StatusCategory } from '@atrium/shared'
import type { Prisma, SelectQuery } from '@common/prisma'
import type {
  createStatusToolSchema,
  deleteStatusToolSchema,
  reorderStatusToolSchema,
  updateStatusToolSchema,
} from './statuses.schema'
import type {
  MOVE_TARGET_SELECT,
  NEW_TASK_STATUS_SELECT,
  STATUS_SEED_SELECT,
  STATUS_SELECT,
  STATUS_CATEGORY_SELECT,
  STATUS_RANK_SELECT,
  RANKED_STATUS_SELECT,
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

export type StatusCategoryRow = Prisma.StatusGetPayload<
  SelectQuery<typeof STATUS_CATEGORY_SELECT>
>

export type StatusRankRow = Prisma.StatusGetPayload<
  SelectQuery<typeof STATUS_RANK_SELECT>
>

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

export type RankedStatus = Prisma.StatusGetPayload<
  SelectQuery<typeof RANKED_STATUS_SELECT>
>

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

export type CreateStatusToolInput = z.infer<typeof createStatusToolSchema>

export type UpdateStatusToolInput = z.infer<typeof updateStatusToolSchema>

export type ReorderStatusToolInput = z.infer<typeof reorderStatusToolSchema>

export type DeleteStatusToolInput = z.infer<typeof deleteStatusToolSchema>
