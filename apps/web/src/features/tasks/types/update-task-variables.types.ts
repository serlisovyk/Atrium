import type { UpdateTaskRequest } from '@atrium/shared'
import type { TaskTextBase } from './task-text-base.types'

export interface UpdateTaskVariables {
  number: number
  request: UpdateTaskRequest
  base?: TaskTextBase
}
