import { useKnownLabelIds } from '@features/labels'
import { useWorkspace } from '@features/workspaces'
import { useCreateTaskMutation } from '../../queries'
import type { TemplateTaskFormValues } from '../../types'
import { toCreateTaskRequest } from '../../utils'

export function useCreateTask(projectKey: string) {
  const { slug } = useWorkspace()

  const { createTask } = useCreateTaskMutation(slug, projectKey)

  const { keepKnown, refreshOnInvalid } = useKnownLabelIds(projectKey)

  const create = async (values: TemplateTaskFormValues) => {
    const labelIds = keepKnown(values.labelIds)

    try {
      return await createTask(toCreateTaskRequest({ ...values, labelIds }))
    } catch (error) {
      refreshOnInvalid(error)

      throw error
    }
  }

  return { create }
}
