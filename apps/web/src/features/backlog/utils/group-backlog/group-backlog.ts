import { SPRINT_STATE, type Sprint, type Status, type Task } from '@atrium/shared'
import { countOpenTasks, getOpenStatusIds } from '@features/sprints'
import type { BacklogGroup } from '../../types'

function toGroup(
  sprint: Sprint | null,
  tasks: Task[],
  openCount: number,
): BacklogGroup {
  const points = tasks.reduce((sum, { points: taskPoints }) => {
    const total = sum + (taskPoints ?? 0)

    return total
  }, 0)

  return { sprint, tasks, points, openCount }
}

export function groupBacklog(
  tasks: readonly Task[],
  sprints: readonly Sprint[],
  statuses: readonly Status[],
): BacklogGroup[] {
  const topLevel = tasks.filter(({ parentId }) => parentId === null)

  const openStatusIds = getOpenStatusIds(statuses)

  const sprintGroups = sprints
    .filter(({ state }) => state !== SPRINT_STATE.COMPLETED)
    .map((sprint) => {
      const sprintTasks = tasks.filter(({ sprintId }) => sprintId === sprint.id)

      return toGroup(
        sprint,
        topLevel.filter(({ sprintId }) => sprintId === sprint.id),
        countOpenTasks(sprintTasks, statuses),
      )
    })

  const backlogTasks = topLevel.filter(({ sprintId, statusId }) => {
    return sprintId === null && openStatusIds.includes(statusId)
  })

  const backlogGroup = toGroup(
    null,
    backlogTasks,
    countOpenTasks(backlogTasks, statuses),
  )

  return [...sprintGroups, backlogGroup]
}
