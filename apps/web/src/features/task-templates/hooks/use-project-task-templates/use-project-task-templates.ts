import { useLabelsQuery } from '@features/labels'
import { useProject } from '@features/projects'
import { useTaskTemplatesQuery } from '@features/tasks'
import { useWorkspace } from '@features/workspaces'

export function useProjectTaskTemplates() {
  const { slug } = useWorkspace()

  const { key, archivedAt } = useProject()

  const templatesQuery = useTaskTemplatesQuery(slug, key)
  const labelsQuery = useLabelsQuery(slug, key)

  const { templates, refetch: refetchTemplates } = templatesQuery
  const { labels } = labelsQuery

  const isArchived = archivedAt !== null

  const templateList = templates ?? []
  const labelList = labels ?? []

  const isFailed = templatesQuery.isError && templates === undefined

  const areLabelsPending = labels === undefined && !labelsQuery.isError

  const isPending = !isFailed && (templates === undefined || areLabelsPending)

  const refetch = () => {
    void refetchTemplates()
  }

  return {
    templates: templateList,
    labels: labelList,
    isArchived,
    isPending,
    isFailed,
    refetch,
  }
}
