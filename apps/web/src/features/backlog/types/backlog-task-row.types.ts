import type { Status, Task } from '@atrium/shared'
import type { BacklogGroup } from './backlog-group.types'
import type { MoveTaskHandler } from './move-task-handler.types'

export interface BacklogTaskRowProps {
  task: Task
  status: Status | undefined
  groups: readonly BacklogGroup[]
  projectKey: string
  canMove: boolean
  isMoved: boolean
  onMove: MoveTaskHandler
}
