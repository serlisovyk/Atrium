import { useWorkspace } from '@features/workspaces'
import { useEmptyTrashMutation } from '../../queries'

export function useEmptyTrash(projectKey: string) {
  const { slug } = useWorkspace()

  const { emptyTrash: empty, isError } = useEmptyTrashMutation(slug, projectKey)

  return { empty, isError }
}
