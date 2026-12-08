import { useMembersQuery } from '@features/members'
import { useWorkspace } from '@features/workspaces'
import { useStatusesQuery, useTasksQuery } from '../../queries'
import { groupTasks } from '../../utils'

export function useProjectTasks(projectKey: string) {
  const { slug } = useWorkspace()

  const tasksQuery = useTasksQuery(slug, projectKey)
  const statusesQuery = useStatusesQuery(slug, projectKey)
  const { members } = useMembersQuery(slug)

  const { tasks, refetch: refetchTasks } = tasksQuery
  const { statuses, refetch: refetchStatuses } = statusesQuery

  const isReady = tasks !== undefined && statuses !== undefined
  const isFailed =
    (tasksQuery.isError && tasks === undefined) ||
    (statusesQuery.isError && statuses === undefined)
  const isPending = !isFailed && !isReady
  const isEmpty = isReady && tasks.length === 0

  const groups = isReady ? groupTasks(tasks, statuses, members ?? []) : []

  const refetch = () => {
    void refetchTasks()
    void refetchStatuses()
  }

  return { groups, isEmpty, isPending, isFailed, refetch }
}
