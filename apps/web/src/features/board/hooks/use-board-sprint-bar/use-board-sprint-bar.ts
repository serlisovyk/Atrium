import { useState } from 'react'
import { SPRINT_STATE } from '@atrium/shared'
import { getLocalDate } from '@shared/utils/get-local-date'
import { countOpenTasks, useSprintsQuery } from '@features/sprints'
import { useStatusesQuery, useTasksQuery } from '@features/tasks'
import { EDITOR_ROLES, useWorkspace } from '@features/workspaces'
import { getDonePoints } from '../../utils'
import { useBoardSprintScope } from '../use-board-sprint-scope'

export function useBoardSprintBar(projectKey: string, isArchived: boolean) {
  const { slug, role } = useWorkspace()

  const { scope, changeScope, openBacklog } = useBoardSprintScope()

  const [today] = useState(() => getLocalDate(new Date()))

  const sprintsQuery = useSprintsQuery(slug, projectKey)
  const tasksQuery = useTasksQuery(slug, projectKey)
  const statusesQuery = useStatusesQuery(slug, projectKey)

  const { sprints, refetch: refetchSprints } = sprintsQuery
  const { tasks, refetch: refetchTasks } = tasksQuery
  const { statuses, refetch: refetchStatuses } = statusesQuery

  const isLoaded =
    sprints !== undefined && tasks !== undefined && statuses !== undefined

  const isFailed =
    !isLoaded &&
    (sprintsQuery.isError || tasksQuery.isError || statusesQuery.isError)

  const activeSprint = sprints?.find(({ state }) => state === SPRINT_STATE.ACTIVE)

  const plannedSprints = (sprints ?? []).filter(({ state }) => {
    return state === SPRINT_STATE.PLANNED
  })

  const sprintTasks = (tasks ?? []).filter(({ sprintId }) => {
    return sprintId === activeSprint?.id
  })

  const donePoints = getDonePoints(sprintTasks, statuses ?? [])
  const openCount = countOpenTasks(sprintTasks, statuses ?? [])

  const hasNoActiveSprint = isLoaded && activeSprint === undefined

  const canComplete = EDITOR_ROLES.includes(role) && !isArchived

  const refetch = () => {
    void refetchSprints()
    void refetchTasks()
    void refetchStatuses()
  }

  return {
    scope,
    today,
    activeSprint,
    plannedSprints,
    donePoints,
    openCount,
    hasNoActiveSprint,
    canComplete,
    changeScope,
    openBacklog,
    isFailed,
    refetch,
  }
}
