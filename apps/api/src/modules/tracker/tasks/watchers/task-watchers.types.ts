import type { Prisma, SelectQuery } from '@common/prisma'
import type { WATCHED_SELECT, WATCHER_SELECT } from './task-watchers.constants'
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

export type WatchedRef = Prisma.TaskWatcherGetPayload<
  SelectQuery<typeof WATCHED_SELECT>
>

export type WatcherRef = Prisma.TaskWatcherGetPayload<
  SelectQuery<typeof WATCHER_SELECT>
>
