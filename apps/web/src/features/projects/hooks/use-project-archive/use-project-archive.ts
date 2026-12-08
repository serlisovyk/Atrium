import { useWorkspace } from '@features/workspaces'
import { useArchiveProjectMutation, useRestoreProjectMutation } from '../../queries'
import { useProject } from '../use-project'

export function useProjectArchive() {
  const { slug } = useWorkspace()

  const { key, archivedAt } = useProject()

  const archiveMutation = useArchiveProjectMutation(slug, key)
  const restoreMutation = useRestoreProjectMutation(slug, key)

  const isArchived = archivedAt !== null
  const isPending = archiveMutation.isPending || restoreMutation.isPending
  const isFailed = archiveMutation.isError || restoreMutation.isError

  const toggle = () => {
    if (isArchived) {
      restoreMutation.restoreProject()

      return
    }

    archiveMutation.archiveProject()
  }

  return { isArchived, isPending, isFailed, toggle }
}
