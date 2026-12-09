import { useProject } from '@features/projects'
import { useWorkspace } from '@features/workspaces'
import { useDeleteLabelMutation } from '../../queries'

export function useDeleteLabel() {
  const { slug } = useWorkspace()

  const { key } = useProject()

  const { deleteLabel: remove, isError } = useDeleteLabelMutation(slug, key)

  return { remove, isError }
}
