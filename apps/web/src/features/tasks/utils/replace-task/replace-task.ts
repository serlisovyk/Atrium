import type { Task } from '@atrium/shared'

export function replaceTask<Item extends Task>(tasks: readonly Item[], next: Task) {
  return tasks.map((task) => {
    if (task.id !== next.id || task.updatedAt > next.updatedAt) return task

    return { ...task, ...next }
  })
}
