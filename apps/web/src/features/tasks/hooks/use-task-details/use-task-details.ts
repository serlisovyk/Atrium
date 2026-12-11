import { useSessionQuery } from '@features/auth'
import { useWorkspace } from '@features/workspaces'
import { useTasksQuery, useUpdateTaskMutation } from '../../queries'
import type { TaskDetailsProps, TaskFormValues } from '../../types'
import {
  buildTaskFields,
  getSprintOptions,
  getTaskAccess,
  toTaskFormValues,
  toUpdateTaskRequest,
} from '../../utils'
import { useEstimateUnits } from '../use-estimate-units'
import { useTaskOptions } from '../use-task-options'
import { useTaskSprints } from '../use-task-sprints'

export function useTaskDetails(props: TaskDetailsProps) {
  const { task, projectKey, isArchived, hasSprints } = props

  const { slug, role } = useWorkspace()

  const { user } = useSessionQuery()

  const { tasks = [] } = useTasksQuery(slug, projectKey)

  const options = useTaskOptions(projectKey, task.assigneeId)

  const hasSprint = hasSprints && task.parentId === null

  const sprintsQuery = useTaskSprints(projectKey, hasSprint)

  const { statuses, assignees } = options

  const { updateTask } = useUpdateTaskMutation(slug, projectKey)

  const units = useEstimateUnits()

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
  const parent = tasks.find(({ id }) => id === task.parentId)

  const update = async (values: TaskFormValues) => {
    const request = toUpdateTaskRequest(values, task)

    if (Object.keys(request).length === 0) return

    await updateTask({ number: task.number, request })
  }

  return {
    access,
    statuses,
    subtasks,
    parent,
    defaultValues: toTaskFormValues(task, units),
    fields: buildTaskFields({
      statuses,
      assignees,
      access,
      hasPoints,
      sprintOptions,
    }),
    isPending,
    isFailed,
    refetch,
    update,
  }
}
