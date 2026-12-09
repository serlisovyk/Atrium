import { useWorkspace } from '@features/workspaces'
import { useTaskFeedQuery } from '../../queries'
import type { TaskFeedProps } from '../../types'
import { useTaskFeedRealtime } from '../use-task-feed-realtime'

export function useTaskFeed({ task, projectKey }: TaskFeedProps) {
  const { slug } = useWorkspace()

  useTaskFeedRealtime(task, projectKey)

  const { items, hasOlder, isFetchingOlder, isError, loadOlder, refetch } =
    useTaskFeedQuery(slug, projectKey, task.number)

  const isFailed = isError && items === undefined
  const isPending = !isFailed && items === undefined

  const retry = () => {
    void refetch()
  }

  return { items, hasOlder, isFetchingOlder, isPending, isFailed, loadOlder, retry }
}
