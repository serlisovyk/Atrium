import { useTaskTemplatesQuery } from '@features/tasks'
import { useWorkspace } from '@features/workspaces'

export function useHasTaskTemplates(projectKey: string) {
  const { slug } = useWorkspace()

  const { templates } = useTaskTemplatesQuery(slug, projectKey)

  return templates !== undefined && templates.length > 0
}
