import { useSprintsQuery } from '@features/sprints'
import { useWorkspace } from '@features/workspaces'

export function useTaskSprints(projectKey: string, isEnabled: boolean) {
  const { slug } = useWorkspace()

  const {
    sprints,
    isError,
    refetch: refetchSprints,
  } = useSprintsQuery(slug, projectKey, isEnabled)

  const isFailed = isEnabled && isError && sprints === undefined
  const isPending = isEnabled && !isFailed && sprints === undefined

  const refetch = () => {
    void refetchSprints()
  }

  const loaded = sprints ?? []

  return { sprints: loaded, isPending, isFailed, refetch }
}
