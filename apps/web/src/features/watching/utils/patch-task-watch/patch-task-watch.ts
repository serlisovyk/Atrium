import type { TasksResponse } from '@atrium/shared'

export function patchTaskWatch(
  list: TasksResponse | undefined,
  number: number,
  isWatching: boolean,
) {
  if (!list) return list

  return {
    ...list,
    tasks: list.tasks.map((task) => {
      if (task.number !== number || task.isWatching === isWatching) return task

      const watcherCount = Math.max(0, task.watcherCount + (isWatching ? 1 : -1))

      return { ...task, isWatching, watcherCount }
    }),
  }
}
