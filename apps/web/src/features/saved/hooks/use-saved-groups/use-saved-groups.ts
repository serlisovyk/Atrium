import { SAVED_KIND } from '@atrium/shared'
import { useSavedQuery } from '../../queries'

export function useSavedGroups() {
  const { items, hasMore, isLoadingMore, isPending, isError, loadMore, refetch } =
    useSavedQuery()

  const tasks = items?.filter((item) => item.kind === SAVED_KIND.TASK) ?? []
  const projects = items?.filter((item) => item.kind === SAVED_KIND.PROJECT) ?? []

  const isEmpty = items?.length === 0
  const isFailed = isError && items === undefined

  return {
    tasks,
    projects,
    isEmpty,
    hasMore,
    isLoadingMore,
    isPending,
    isFailed,
    loadMore,
    refetch,
  }
}
