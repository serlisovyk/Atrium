import { useProject } from '@features/projects'
import { useWorkspace } from '@features/workspaces'
import { useCreateLabelMutation } from '../../queries'

export function useCreateLabel() {
  const { slug } = useWorkspace()

  const { key } = useProject()

  const { createLabel: create } = useCreateLabelMutation(slug, key)

  return { create }
}
