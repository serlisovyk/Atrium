import { keepPreviousData, queryOptions, useQuery } from '@tanstack/react-query'
import { API_QUERY_KEYS } from '@shared/config'
import { PREFETCH_STALE_TIME } from '@shared/constants'
import { taskListService } from '../task-list-service'
import type { TaskListRequest } from '../types'

export function taskListQueryOptions(
  slug: string,
  key: string,
  request: TaskListRequest,
) {
  return queryOptions({
    queryKey: API_QUERY_KEYS.projectTaskList(slug, key, request),
    queryFn: () => taskListService.list(slug, key, request),
    staleTime: PREFETCH_STALE_TIME,
  })
}

export function useTaskListQuery(
  slug: string,
  key: string,
  request: TaskListRequest,
) {
  const { data, isPending, isError, isSuccess, isPlaceholderData, refetch } =
    useQuery({
      ...taskListQueryOptions(slug, key, request),
      placeholderData: keepPreviousData,
    })

  const isSettled = isSuccess && !isPlaceholderData

  return {
    tasks: data?.tasks,
    total: data?.total,
    isPending,
    isError,
    isSettled,
    refetch,
  }
}
