import { useState } from 'react'
import type { Task } from '@atrium/shared'
import { getLocalDate } from '@shared/utils/get-local-date'
import { useSessionQuery } from '@features/auth'
import { useSprintsQuery } from '@features/sprints'
import { getTaskAccess, useStatusesQuery, useTasksQuery } from '@features/tasks'
import { EDITOR_ROLES, useWorkspace } from '@features/workspaces'
import { groupBacklog } from '../../utils'
import { useMoveTask } from '../use-move-task'

export function useBacklog(projectKey: string, isArchived: boolean) {
  const { slug, role } = useWorkspace()

  const { user } = useSessionQuery()

  const tasksQuery = useTasksQuery(slug, projectKey)
  const statusesQuery = useStatusesQuery(slug, projectKey)
  const sprintsQuery = useSprintsQuery(slug, projectKey)

  const [today] = useState(() => getLocalDate(new Date()))

  const { moveTask, movedTaskId } = useMoveTask(projectKey)

  const { tasks, refetch: refetchTasks } = tasksQuery
  const { statuses, refetch: refetchStatuses } = statusesQuery
  const { sprints, refetch: refetchSprints } = sprintsQuery

  const isLoaded =
    tasks !== undefined && statuses !== undefined && sprints !== undefined

  const isFailed =
    !isLoaded &&
    (tasksQuery.isError || statusesQuery.isError || sprintsQuery.isError)

  const isPending = !isLoaded && !isFailed

  const loadedStatuses = statuses ?? []

  const groups = groupBacklog(tasks ?? [], sprints ?? [], loadedStatuses)

  const canMove = (task: Task) => {
    return getTaskAccess(role, user?.id, task, isArchived).canEdit
  }

  const canManageSprints = EDITOR_ROLES.includes(role) && !isArchived

  const refetch = () => {
    void refetchTasks()
    void refetchStatuses()
    void refetchSprints()
  }

  return {
    groups,
    statuses: loadedStatuses,
    canMove,
    canManageSprints,
    today,
    moveTask,
    movedTaskId,
    isPending,
    isFailed,
    refetch,
  }
}
