import { queryOptions, useQuery } from '@tanstack/react-query'
import { API_QUERY_KEYS } from '@shared/config'
import { PREFETCH_STALE_TIME } from '@shared/constants'
import { myTasksService } from '../my-tasks-service'

export function myTasksQueryOptions(slug: string) {
  return queryOptions({
    queryKey: API_QUERY_KEYS.myTasks(slug),
    queryFn: () => myTasksService.list(slug),
    staleTime: PREFETCH_STALE_TIME,
  })
}

export function useMyTasksQuery(slug: string) {
  const { data, isPending, isError, refetch } = useQuery(myTasksQueryOptions(slug))

  return { myTasks: data?.tasks, isPending, isError, refetch }
}
