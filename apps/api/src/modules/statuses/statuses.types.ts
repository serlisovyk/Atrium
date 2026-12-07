import type { StatusCategory } from '@atrium/shared'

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
