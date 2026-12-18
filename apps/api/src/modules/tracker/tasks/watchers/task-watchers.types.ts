export interface TaskWatchState {
  isWatching: boolean
  watcherCount: number
}

export interface WatcherTotals {
  _all: number
}

export interface WatcherCount {
  taskId: string
  _count: WatcherTotals
}

export interface WatchedRef {
  taskId: string
}

export interface WatcherRef {
  userId: string
}
