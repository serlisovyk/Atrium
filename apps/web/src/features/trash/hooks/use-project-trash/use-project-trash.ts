import { useWorkspace } from '@features/workspaces'
import { useTrashQuery } from '../../queries'
import { canPurgeTrash } from '../../utils'

export function useProjectTrash(projectKey: string) {
  const { slug, role } = useWorkspace()

  const { tasks, isPending, isError, refetch } = useTrashQuery(slug, projectKey)

  const isFailed = isError && tasks === undefined

  const isEmpty = tasks?.length === 0

  const count = tasks?.length ?? 0

  const canClear = canPurgeTrash(role) && count > 0

  return {
    tasks,
    isPending,
    isFailed,
    isEmpty,
    count,
    canClear,
    refetch: () => {
      void refetch()
    },
  }
}
