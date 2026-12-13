import type { MyTask } from '@atrium/shared'
import type { BoardCardData } from '@features/board'

export interface MyTaskBoardCard extends BoardCardData {
  project: MyTask['project']
}
