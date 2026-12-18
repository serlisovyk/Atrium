import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { TasksResponse } from '@atrium/shared'
import { API_QUERY_KEYS } from '@shared/config'
import { patchTaskWatch } from '../utils'
import type { WatchContext, WatchVariables } from '../types'
import { watchingService } from '../watching-service'

export function useWatchTaskMutation(slug: string, key: string) {
  const queryClient = useQueryClient()

  const tasksKey = API_QUERY_KEYS.projectTasks(slug, key)

  const { mutate: setTaskWatched } = useMutation({
    mutationFn: ({ number, isWatching }: WatchVariables) => {
      if (isWatching) return watchingService.watch(slug, key, number)

      return watchingService.unwatch(slug, key, number)
    },
    onMutate: async ({ number, isWatching }): Promise<WatchContext> => {
      await queryClient.cancelQueries({ queryKey: tasksKey, exact: true })

      const previousTasks = queryClient.getQueryData<TasksResponse>(tasksKey)

      queryClient.setQueryData<TasksResponse>(tasksKey, (list) =>
        patchTaskWatch(list, number, isWatching),
      )

      return { previousTasks }
    },
    onError: (_error, _variables, context) => {
      queryClient.setQueryData<TasksResponse>(tasksKey, context?.previousTasks)
    },
    meta: { invalidates: [tasksKey] },
  })

  return { setTaskWatched }
}
