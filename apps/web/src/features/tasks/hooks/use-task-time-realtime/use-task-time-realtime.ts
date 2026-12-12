import { useQueryClient } from '@tanstack/react-query'
import type { Task } from '@atrium/shared'
import { API_QUERY_KEYS } from '@shared/config'
import { useSocketEvents } from '@shared/realtime'
import { useWorkspace } from '@features/workspaces'
import { TASK_TIME_SUBSCRIPTIONS } from '../../constants'
import { useTasksQuery } from '../../queries'

export function useTaskTimeRealtime(task: Task, projectKey: string) {
  const { slug } = useWorkspace()

  const queryClient = useQueryClient()

  const { tasks } = useTasksQuery(slug, projectKey)

  useSocketEvents(TASK_TIME_SUBSCRIPTIONS, (event) => {
    const isSubtask = tasks?.some(({ id, parentId }) => {
      return id === event.taskId && parentId === task.id
    })

    if (event.taskId !== task.id && !isSubtask) return

    void queryClient.invalidateQueries({
      queryKey: API_QUERY_KEYS.projectTasks(slug, projectKey),
    })
  })
}
