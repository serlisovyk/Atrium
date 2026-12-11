import { useQuery } from '@tanstack/react-query'
import { API_QUERY_KEYS } from '@shared/config'
import { myTasksService } from '../my-tasks-service'

export function useMyTasksQuery(slug: string) {
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: API_QUERY_KEYS.myTasks(slug),
    queryFn: () => myTasksService.list(slug),
  })

  return { myTasks: data?.tasks, isPending, isError, refetch }
}
