import type { TaskWatchState } from './task-watchers.types'

export const NOT_WATCHED: TaskWatchState = { isWatching: false, watcherCount: 0 }

export const WATCHER_SELECT = { userId: true } as const

export const WATCHED_SELECT = { taskId: true } as const
