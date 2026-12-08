import { useWorkspace } from '@features/workspaces'
import { useCreateTaskMutation } from '../../queries'
import type { CreateTaskFormValues } from '../../types'
import { toCreateTaskRequest } from '../../utils'

export function useCreateTask(projectKey: string) {
  const { slug } = useWorkspace()

  const { createTask } = useCreateTaskMutation(slug, projectKey)

  const create = (values: CreateTaskFormValues) => {
    return createTask(toCreateTaskRequest(values))
  }

  return { create }
}
