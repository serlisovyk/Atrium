import type { BoardColumnData } from './board-column-data.types'

export interface BoardColumnProps {
  column: BoardColumnData
  projectKey: string
  canCreate: boolean
}
