import { useProject } from '@features/projects'
import { useWorkspace } from '@features/workspaces'
import { useDeleteTaskTemplateMutation } from '../../queries'

export function useDeleteTaskTemplate() {
  const { slug } = useWorkspace()

  const { key } = useProject()

  const { deleteTemplate: remove, isError } = useDeleteTaskTemplateMutation(
    slug,
    key,
  )

  return { remove, isError }
}
