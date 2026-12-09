import { useQueryClient } from '@tanstack/react-query'
import type { Task } from '@atrium/shared'
import { API_QUERY_KEYS } from '@shared/config'
import { useSocketEvents } from '@shared/realtime'
import { useWorkspace } from '@features/workspaces'
import { TASK_COMMENT_SUBSCRIPTIONS } from '../../constants'

export function useTaskFeedRealtime(task: Task, projectKey: string) {
  const { slug } = useWorkspace()

  const queryClient = useQueryClient()

  useSocketEvents(TASK_COMMENT_SUBSCRIPTIONS, (event) => {
    if (event.taskId !== task.id) return

    void queryClient.invalidateQueries({
      queryKey: API_QUERY_KEYS.taskFeed(slug, projectKey, task.number),
    })
  })
}
