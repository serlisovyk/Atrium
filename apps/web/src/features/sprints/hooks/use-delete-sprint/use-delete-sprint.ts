import { useWorkspace } from '@features/workspaces'
import { useDeleteSprintMutation } from '../../queries'

export function useDeleteSprint(projectKey: string) {
  const { slug } = useWorkspace()

  const { deleteSprint: remove, isError } = useDeleteSprintMutation(slug, projectKey)

  return { remove, isError }
}
