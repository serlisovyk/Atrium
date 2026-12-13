import type { MyTask, Status } from '@atrium/shared'

export function placeMyTask(
  myTasks: readonly MyTask[],
  taskId: string,
  status: Status,
) {
  return myTasks.map((myTask) => {
    if (myTask.task.id !== taskId) return myTask

    return { ...myTask, task: { ...myTask.task, statusId: status.id }, status }
  })
}
