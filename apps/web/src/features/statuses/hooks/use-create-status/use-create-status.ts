import { useProject } from '@features/projects'
import { useWorkspace } from '@features/workspaces'
import { useCreateStatusMutation } from '../../queries'

export function useCreateStatus() {
  const { slug } = useWorkspace()

  const { key } = useProject()

  const { createStatus: create } = useCreateStatusMutation(slug, key)

  return { create }
}
