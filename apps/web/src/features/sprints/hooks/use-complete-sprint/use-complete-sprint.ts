import type { Sprint } from '@atrium/shared'
import { useWorkspace } from '@features/workspaces'
import { useCompleteSprintMutation } from '../../queries'
import type { CompleteSprintFormValues } from '../../types'

export function useCompleteSprint(projectKey: string, sprint: Sprint) {
  const { slug } = useWorkspace()

  const { completeSprint } = useCompleteSprintMutation(slug, projectKey)

  const complete = (values: CompleteSprintFormValues) => {
    const { moveTo } = values

    const target = moveTo === '' ? null : moveTo

    return completeSprint({ sprintId: sprint.id, request: { moveTo: target } })
  }

  return { complete }
}
