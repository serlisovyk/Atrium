import { useSessionQuery } from '@features/auth'
import { useWorkspace } from '@features/workspaces'
import { useTasksQuery, useUpdateTaskMutation } from '../../queries'
import type { TaskDetailsProps, TaskFormValues } from '../../types'
import {
  buildTaskFields,
  getTaskAccess,
  toTaskFormValues,
  toUpdateTaskRequest,
} from '../../utils'
import { useEstimateUnits } from '../use-estimate-units'
import { useTaskOptions } from '../use-task-options'

export function useTaskDetails({ task, projectKey, isArchived }: TaskDetailsProps) {
  const { slug, role } = useWorkspace()

  const { user } = useSessionQuery()

  const { tasks = [] } = useTasksQuery(slug, projectKey)

  const { statuses, assignees, isPending, isFailed, refetch } = useTaskOptions(
    projectKey,
    task.assigneeId,
  )

  const { updateTask } = useUpdateTaskMutation(slug, projectKey)

  const units = useEstimateUnits()

  const access = getTaskAccess(role, user?.id, task, isArchived)

  const hasPoints = task.parentId === null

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
    fields: buildTaskFields({ statuses, assignees, access, hasPoints }),
    isPending,
    isFailed,
    refetch,
    update,
  }
}
