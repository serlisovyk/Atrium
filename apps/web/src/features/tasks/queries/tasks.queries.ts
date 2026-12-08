import { useMutation, useQuery } from '@tanstack/react-query'
import type { CreateTaskRequest } from '@atrium/shared'
import { API_QUERY_KEYS } from '@shared/config'
import { tasksService } from '../tasks-service'

export function useTasksQuery(slug: string, key: string) {
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: API_QUERY_KEYS.projectTasks(slug, key),
    queryFn: () => tasksService.list(slug, key),
  })

  return { tasks: data?.tasks, isPending, isError, refetch }
}

export function useStatusesQuery(slug: string, key: string) {
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: API_QUERY_KEYS.projectStatuses(slug, key),
    queryFn: () => tasksService.listStatuses(slug, key),
  })

  return { statuses: data?.statuses, isPending, isError, refetch }
}

export function useCreateTaskMutation(slug: string, key: string) {
  const { mutateAsync: createTask, isPending } = useMutation({
    mutationFn: (request: CreateTaskRequest) => {
      return tasksService.create(slug, key, request)
    },
    meta: { invalidates: [API_QUERY_KEYS.projectTasks(slug, key)] },
  })

  return { createTask, isPending }
}
