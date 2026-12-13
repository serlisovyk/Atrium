import type { BoardCardData } from './board-column-data.types'

export interface BoardCardProps {
  card: BoardCardData
  projectKey: string
  projectName?: string
  isDraggable: boolean
}
