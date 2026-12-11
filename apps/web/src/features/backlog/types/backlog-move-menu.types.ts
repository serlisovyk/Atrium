import type { Task } from '@atrium/shared'
import type { BacklogGroup } from './backlog-group.types'
import type { MoveTaskHandler } from './move-task-handler.types'

export interface BacklogMoveMenuProps {
  task: Task
  groups: readonly BacklogGroup[]
  onMove: MoveTaskHandler
}
