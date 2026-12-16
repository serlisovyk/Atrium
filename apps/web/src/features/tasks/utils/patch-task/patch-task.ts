import type { Task, UpdateTaskRequest } from '@atrium/shared'

export function patchTask<Item extends Task>(
  tasks: readonly Item[],
  number: number,
  request: UpdateTaskRequest,
) {
  return tasks.map((task) =>
    task.number === number ? { ...task, ...request } : task,
  )
}
