import type { Task, UpdateTaskRequest } from '@atrium/shared'

export function patchTask(
  tasks: readonly Task[],
  number: number,
  request: UpdateTaskRequest,
) {
  return tasks.map((task) =>
    task.number === number ? { ...task, ...request } : task,
  )
}
