import type { StatusCategory } from '@atrium/shared'
import type { BoardColumnData } from '@features/board'
import type { MyTaskBoardCard } from './my-task-board-card.types'

export interface MyTaskBoardColumn extends BoardColumnData {
  categories: readonly StatusCategory[]
  cards: readonly MyTaskBoardCard[]
}
