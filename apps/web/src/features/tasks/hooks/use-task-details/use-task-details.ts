import { useSessionQuery } from '@features/auth'
import { useWorkspace } from '@features/workspaces'
import { useUpdateTaskMutation } from '../../queries'
import type { TaskFormValues, TaskDetailsProps } from '../../types'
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

  const { statuses, assignees, isPending, isFailed, refetch } = useTaskOptions(
    projectKey,
    task.assigneeId,
  )

  const { updateTask } = useUpdateTaskMutation(slug, projectKey)

  const units = useEstimateUnits()

  const access = getTaskAccess(role, user?.id, task, isArchived)

  const update = async (values: TaskFormValues) => {
    const request = toUpdateTaskRequest(values, task)

    if (Object.keys(request).length === 0) return

    await updateTask({ number: task.number, request })
  }

  return {
    access,
    defaultValues: toTaskFormValues(task, units),
    fields: buildTaskFields(statuses, assignees, access),
    isPending,
    isFailed,
    refetch,
    update,
  }
}
