import type { Status } from '@atrium/shared'
import type { BacklogGroup } from './backlog-group.types'
import type { CanMoveTask } from './can-move-task.types'
import type { MoveTaskHandler } from './move-task-handler.types'

export interface BacklogBlockProps {
  group: BacklogGroup
  groups: readonly BacklogGroup[]
  statuses: readonly Status[]
  projectKey: string
  canMove: CanMoveTask
  canManageSprints: boolean
  today: string
  movedTaskId: string | null
  onMove: MoveTaskHandler
}
