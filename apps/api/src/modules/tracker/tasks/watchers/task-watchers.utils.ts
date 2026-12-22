import type { TaskWatchState, WatchedRef, WatcherCount } from './task-watchers.types'

export function toWatchStates(
  counts: readonly WatcherCount[],
  watched: readonly WatchedRef[],
): ReadonlyMap<string, TaskWatchState> {
  const watchedIds = new Set(watched.map(({ taskId }) => taskId))

  const states = new Map<string, TaskWatchState>()

  for (const { taskId, _count } of counts) {
    const isWatching = watchedIds.has(taskId)

    states.set(taskId, { isWatching, watcherCount: _count._all })
  }

  return states
}
