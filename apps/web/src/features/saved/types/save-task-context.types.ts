import type { TasksResponse } from '@atrium/shared'
import type { SaveContext } from './save-context.types'

export interface SaveTaskContext extends SaveContext {
  previousTasks: TasksResponse | undefined
}
