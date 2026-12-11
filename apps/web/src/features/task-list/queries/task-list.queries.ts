import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { API_QUERY_KEYS } from '@shared/config'
import { taskListService } from '../task-list-service'
import type { TaskListRequest } from '../types'

export function useTaskListQuery(
  slug: string,
  key: string,
  request: TaskListRequest,
) {
  const { data, isPending, isError, isSuccess, isPlaceholderData, refetch } =
    useQuery({
      queryKey: API_QUERY_KEYS.projectTaskList(slug, key, request),
      queryFn: () => taskListService.list(slug, key, request),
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
