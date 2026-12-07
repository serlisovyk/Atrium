import type { StatusCategory } from '@atrium/shared'

export interface RequiredStatusCounts {
  openCount: number
  doneCount: number
  replacement: StatusCategory | null
}
