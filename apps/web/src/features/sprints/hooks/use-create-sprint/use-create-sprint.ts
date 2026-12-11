import { useWorkspace } from '@features/workspaces'
import { useCreateSprintMutation } from '../../queries'
import type { SprintFormValues } from '../../types'
import { toSprintRequest } from '../../utils'

export function useCreateSprint(projectKey: string) {
  const { slug } = useWorkspace()

  const { createSprint } = useCreateSprintMutation(slug, projectKey)

  const create = (values: SprintFormValues) => {
    return createSprint(toSprintRequest(values))
  }

  return { create }
}
