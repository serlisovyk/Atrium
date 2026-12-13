import type { Task } from '@atrium/shared'
import type { MyTaskBoardColumn } from './my-task-board-column.types'

export interface MyTasksBoardColumnProps {
  column: MyTaskBoardColumn
  isBlocked: boolean
  canMoveTask: (task: Task) => boolean
}
