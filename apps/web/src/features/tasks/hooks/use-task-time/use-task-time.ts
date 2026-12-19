import { useSessionQuery } from '@features/auth'
import { useWorkspace } from '@features/workspaces'
import { useTimeEntriesQuery } from '../../queries'
import type { TaskTimeProps } from '../../types'
import { getTimeAccess } from '../../utils'
import { useTaskTimeRealtime } from '../use-task-time-realtime'

export function useTaskTime(props: TaskTimeProps) {
  const { task, projectKey, isArchived } = props

  const { slug, role } = useWorkspace()

  const { user } = useSessionQuery()

  useTaskTimeRealtime(task, projectKey)

  const { entries, hasMore, isLoadingMore, isError, loadMore, refetch } =
    useTimeEntriesQuery(slug, projectKey, task.number)

  const canLog = getTimeAccess(role, user?.id, task, isArchived)

  const isFailed = isError && entries === undefined
  const isPending = !isFailed && entries === undefined

  const retry = () => {
    void refetch()
  }

  return {
    entries,
    hasMore,
    isLoadingMore,
    canLog,
    isPending,
    isFailed,
    loadMore,
    retry,
  }
}
