import type { TaskWatchState, WatchedRef, WatcherCount } from './task-watchers.types'

export function toWatchStates(
  counts: readonly WatcherCount[],
  watched: readonly WatchedRef[],
): ReadonlyMap<string, TaskWatchState> {
  const watchedIds = new Set(watched.map(({ taskId }) => taskId))

  return new Map(
    counts.map(({ taskId, _count }) => [
      taskId,
      { isWatching: watchedIds.has(taskId), watcherCount: _count._all },
    ]),
  )
}

export function toUserIds(candidates: readonly (string | null)[]): string[] {
  const ids = candidates.filter((id): id is string => id !== null)

  return [...new Set(ids)]
}
