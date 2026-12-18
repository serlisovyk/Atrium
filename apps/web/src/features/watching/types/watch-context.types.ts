import type { TasksResponse } from '@atrium/shared'

export interface WatchContext {
  previousTasks: TasksResponse | undefined
}
