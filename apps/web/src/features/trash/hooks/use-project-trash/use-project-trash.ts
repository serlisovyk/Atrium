import { useWorkspace } from '@features/workspaces'
import { useTrashQuery } from '../../queries'
import { canPurgeTrash } from '../../utils'

export function useProjectTrash(projectKey: string) {
  const { slug, role } = useWorkspace()

  const {
    tasks,
    total,
    hasMore,
    isLoadingMore,
    isPending,
    isError,
    loadMore,
    refetch,
  } = useTrashQuery(slug, projectKey)

  const isFailed = isError && tasks === undefined

  const isEmpty = tasks?.length === 0

  const count = total ?? 0

  const canClear = canPurgeTrash(role) && count > 0

  return {
    tasks,
    isPending,
    isFailed,
    isEmpty,
    hasMore,
    isLoadingMore,
    count,
    canClear,
    loadMore,
    refetch: () => {
      void refetch()
    },
  }
}
