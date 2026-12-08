import { useProject } from '@features/projects'
import { useStatusesQuery } from '@features/tasks'
import { useWorkspace } from '@features/workspaces'

export function useProjectStatuses() {
  const { slug } = useWorkspace()

  const { key, archivedAt } = useProject()

  const {
    statuses,
    isPending,
    isError,
    refetch: refetchStatuses,
  } = useStatusesQuery(slug, key)

  const isArchived = archivedAt !== null
  const isFailed = isError && statuses === undefined

  const refetch = () => {
    void refetchStatuses()
  }

  return { statuses: statuses ?? [], isArchived, isPending, isFailed, refetch }
}
