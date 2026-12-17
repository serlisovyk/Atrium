export interface TaskWatchState {
  isWatching: boolean
  watcherCount: number
}

export interface WatcherCount {
  taskId: string
  _count: { _all: number }
}

export interface WatchedRef {
  taskId: string
}

export interface WatcherRef {
  userId: string
}
