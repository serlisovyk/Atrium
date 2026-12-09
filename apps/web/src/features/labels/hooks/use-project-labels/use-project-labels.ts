import { useProject } from '@features/projects'
import { useWorkspace } from '@features/workspaces'
import { useLabelsQuery } from '../../queries'

export function useProjectLabels() {
  const { slug } = useWorkspace()

  const { key, archivedAt } = useProject()

  const {
    labels,
    isPending,
    isError,
    refetch: refetchLabels,
  } = useLabelsQuery(slug, key)

  const isArchived = archivedAt !== null
  const isFailed = isError && labels === undefined

  const refetch = () => {
    void refetchLabels()
  }

  return { labels: labels ?? [], isArchived, isPending, isFailed, refetch }
}
