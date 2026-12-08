import { useWorkspace } from '@features/workspaces'
import { useCreateTaskMutation } from '../../queries'
import type { AddSubtaskFormProps, SubtaskFormValues } from '../../types'
import { getDefaultStatusId, toCreateSubtaskRequest } from '../../utils'

export function useCreateSubtask({
  task,
  projectKey,
  statuses,
}: AddSubtaskFormProps) {
  const { slug } = useWorkspace()

  const { createTask } = useCreateTaskMutation(slug, projectKey)

  const create = (values: SubtaskFormValues) => {
    const request = toCreateSubtaskRequest(
      values,
      task.id,
      getDefaultStatusId(statuses),
    )

    return createTask(request)
  }

  return { create }
}
