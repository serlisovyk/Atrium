import type { StatusCategory } from '@atrium/shared'
import type { Prisma, SelectQuery } from '@common/prisma'
import type { MOVE_TARGET_SELECT } from './statuses.constants'

export type MoveTarget = Prisma.StatusGetPayload<
  SelectQuery<typeof MOVE_TARGET_SELECT>
>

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
