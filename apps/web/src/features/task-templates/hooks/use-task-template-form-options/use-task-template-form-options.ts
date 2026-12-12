import { useLabelsQuery } from '@features/labels'
import { useProject } from '@features/projects'
import { useWorkspace } from '@features/workspaces'

export function useTaskTemplateFormOptions() {
  const { slug } = useWorkspace()

  const { key, sprintsEnabled: hasPoints } = useProject()

  const { labels, isError, refetch: refetchLabels } = useLabelsQuery(slug, key)

  const isFailed = isError && labels === undefined
  const isPending = !isFailed && labels === undefined

  const refetch = () => {
    void refetchLabels()
  }

  return {
    labels,
    hasPoints,
    isPending,
    isFailed,
    refetch,
  }
}
