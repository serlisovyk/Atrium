import {
  OPEN_STATUS_CATEGORIES,
  SPRINT_STATE,
  type Sprint,
  type Status,
  type StatusCategory,
  type Task,
} from '@atrium/shared'
import type { BacklogGroup } from '../../types'

const OPEN_CATEGORIES: readonly StatusCategory[] = OPEN_STATUS_CATEGORIES

function toGroup(sprint: Sprint | null, tasks: Task[]): BacklogGroup {
  const points = tasks.reduce((sum, { points: taskPoints }) => {
    const total = sum + (taskPoints ?? 0)

    return total
  }, 0)

  return { sprint, tasks, points }
}

export function groupBacklog(
  tasks: readonly Task[],
  sprints: readonly Sprint[],
  statuses: readonly Status[],
): BacklogGroup[] {
  const topLevel = tasks.filter(({ parentId }) => parentId === null)

  const openStatusIds = statuses
    .filter(({ category }) => OPEN_CATEGORIES.includes(category))
    .map(({ id }) => id)

  const sprintGroups = sprints
    .filter(({ state }) => state !== SPRINT_STATE.COMPLETED)
    .map((sprint) => {
      return toGroup(
        sprint,
        topLevel.filter(({ sprintId }) => sprintId === sprint.id),
      )
    })

  const backlogTasks = topLevel.filter(({ sprintId, statusId }) => {
    return sprintId === null && openStatusIds.includes(statusId)
  })

  return [...sprintGroups, toGroup(null, backlogTasks)]
}
