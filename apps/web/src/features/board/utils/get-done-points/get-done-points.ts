import { STATUS_CATEGORY, type Status, type Task } from '@atrium/shared'

export function getDonePoints(tasks: readonly Task[], statuses: readonly Status[]) {
  const doneStatusIds = statuses
    .filter(({ category }) => category === STATUS_CATEGORY.DONE)
    .map(({ id }) => id)

  const doneTasks = tasks.filter(({ parentId, statusId }) => {
    return parentId === null && doneStatusIds.includes(statusId)
  })

  const points = doneTasks.reduce((sum, { points: taskPoints }) => {
    return sum + (taskPoints ?? 0)
  }, 0)

  return points
}
