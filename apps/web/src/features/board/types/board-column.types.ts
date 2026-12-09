import type { Task } from '@atrium/shared'
import type { BoardColumnData } from './board-column-data.types'

export interface BoardColumnProps {
  column: BoardColumnData
  projectKey: string
  canCreate: boolean
  canReorder: boolean
  canMoveCard: (task: Task) => boolean
}
