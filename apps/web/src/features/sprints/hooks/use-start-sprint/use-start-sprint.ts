import type { Sprint } from '@atrium/shared'
import { useWorkspace } from '@features/workspaces'
import { useStartSprintMutation, useUpdateSprintMutation } from '../../queries'
import type { StartSprintFormValues } from '../../types'
import { toSprintChanges } from '../../utils'

export function useStartSprint(projectKey: string, sprint: Sprint) {
  const { slug } = useWorkspace()

  const { updateSprint } = useUpdateSprintMutation(slug, projectKey)
  const { startSprint } = useStartSprintMutation(slug, projectKey)

  const start = async (values: StartSprintFormValues) => {
    const changes = toSprintChanges(values, sprint)

    const hasChanges = Object.keys(changes).length > 0

    if (hasChanges) {
      await updateSprint({ sprintId: sprint.id, request: changes })
    }

    return startSprint(sprint.id)
  }

  return { start }
}
