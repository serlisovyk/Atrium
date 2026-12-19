import { useInfiniteQuery, useMutation } from '@tanstack/react-query'
import { API_QUERY_KEYS } from '@shared/config'
import { getNextPage } from '@shared/utils/get-next-page'
import { TRASH_FIRST_PAGE } from '../constants'
import { trashService } from '../trash-service'

export function useTrashQuery(slug: string, key: string) {
  const {
    data,
    isPending,
    isError,
    hasNextPage: hasMore,
    isFetchingNextPage: isLoadingMore,
    fetchNextPage,
    refetch,
  } = useInfiniteQuery({
    queryKey: API_QUERY_KEYS.projectTrash(slug, key),
    queryFn: ({ pageParam }) => trashService.list(slug, key, pageParam),
    initialPageParam: TRASH_FIRST_PAGE,
    getNextPageParam: getNextPage,
  })

  const tasks = data?.pages.flatMap((page) => page.tasks)

  const total = data?.pages.at(-1)?.total

  const loadMore = () => {
    void fetchNextPage()
  }

  return {
    tasks,
    total,
    hasMore,
    isLoadingMore,
    isPending,
    isError,
    loadMore,
    refetch,
  }
}

export function usePurgeTaskMutation(slug: string, key: string) {
  const { mutate: purgeTask, isError } = useMutation({
    mutationFn: (number: number) => trashService.purge(slug, key, number),
    meta: { invalidates: [API_QUERY_KEYS.projectTrash(slug, key)] },
  })

  return { purgeTask, isError }
}

export function useEmptyTrashMutation(slug: string, key: string) {
  const { mutate: emptyTrash, isError } = useMutation({
    mutationFn: () => trashService.empty(slug, key),
    meta: { invalidates: [API_QUERY_KEYS.projectTrash(slug, key)] },
  })

  return { emptyTrash, isError }
}
