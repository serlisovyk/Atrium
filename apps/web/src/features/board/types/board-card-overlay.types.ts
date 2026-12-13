import type { BoardCardData } from './board-column-data.types'

export interface BoardCardOverlayProps {
  card: BoardCardData
  projectKey: string
  projectName?: string
}
