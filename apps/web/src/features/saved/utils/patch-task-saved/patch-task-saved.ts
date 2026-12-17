import type { TasksResponse } from '@atrium/shared'

export function patchTaskSaved(
  list: TasksResponse | undefined,
  taskId: string,
  isSaved: boolean,
) {
  if (!list) return list

  return {
    ...list,
    tasks: list.tasks.map((task) => {
      if (task.id !== taskId) return task

      return { ...task, isSaved }
    }),
  }
}
