import { useSessionQuery } from '@features/auth'
import { useWorkspace } from '@features/workspaces'
import { useTasksQuery } from '../../queries'
import type { TaskDetailsProps } from '../../types'
import { buildTaskFields, getSprintOptions, getTaskAccess } from '../../utils'
import { useEstimateUnits } from '../use-estimate-units'
import { useTaskOptions } from '../use-task-options'
import { useTaskSprints } from '../use-task-sprints'

export function useTaskDetails(props: TaskDetailsProps) {
  const { task, projectKey, isArchived, hasSprints } = props

  const { slug, role } = useWorkspace()

  const units = useEstimateUnits()

  const { user } = useSessionQuery()

  const { tasks = [] } = useTasksQuery(slug, projectKey)

  const options = useTaskOptions(projectKey, task.assigneeId)

  const hasSprint = hasSprints && task.parentId === null

  const sprintsQuery = useTaskSprints(projectKey, hasSprint)

  const { statuses, assignees } = options

  const access = getTaskAccess(role, user?.id, task, isArchived)

  const hasPoints = task.parentId === null

  const sprintOptions = hasSprint
    ? getSprintOptions(sprintsQuery.sprints, task.sprintId)
    : undefined

  const isPending = options.isPending || sprintsQuery.isPending
  const isFailed = options.isFailed || sprintsQuery.isFailed

  const refetch = () => {
    options.refetch()
    sprintsQuery.refetch()
  }

  const subtasks = tasks.filter(({ parentId }) => parentId === task.id)

  return {
    access,
    statuses,
    subtasks,
    fields: buildTaskFields({
      statuses,
      assignees,
      access,
      hasPoints,
      sprintOptions,
      units,
    }),
    isPending,
    isFailed,
    refetch,
  }
}
