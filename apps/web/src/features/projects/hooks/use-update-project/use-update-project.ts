import { useWorkspace } from '@features/workspaces'
import { useUpdateProjectMutation } from '../../queries'
import { useProject } from '../use-project'

export function useUpdateProject() {
  const { slug } = useWorkspace()

  const { key } = useProject()

  const { updateProject: update } = useUpdateProjectMutation(slug, key)

  return { update }
}
