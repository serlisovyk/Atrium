import { useWorkspace } from '@features/workspaces'
import { useSetSprintsEnabledMutation } from '../../queries'
import { useProject } from '../use-project'

export function useProjectSprints() {
  const { slug } = useWorkspace()

  const { key, archivedAt, sprintsEnabled } = useProject()

  const { setSprintsEnabled, isPending, isError } = useSetSprintsEnabledMutation(
    slug,
    key,
  )

  const isArchived = archivedAt !== null

  const toggle = () => setSprintsEnabled(!sprintsEnabled)

  return { sprintsEnabled, isArchived, isPending, isFailed: isError, toggle }
}
