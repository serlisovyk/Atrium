import { useWorkspace } from '@features/workspaces'
import { useUpdateSprintMutation } from '../../queries'
import type { SprintFormValues } from '../../types'
import { toSprintRequest } from '../../utils'

export function useUpdateSprint(projectKey: string, sprintId: string) {
  const { slug } = useWorkspace()

  const { updateSprint } = useUpdateSprintMutation(slug, projectKey)

  const update = (values: SprintFormValues) => {
    return updateSprint({ sprintId, request: toSprintRequest(values) })
  }

  return { update }
}
