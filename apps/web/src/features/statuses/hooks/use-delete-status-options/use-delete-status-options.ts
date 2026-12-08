import { useProject } from '@features/projects'
import { useStatusesQuery, useTasksQuery } from '@features/tasks'
import { useWorkspace } from '@features/workspaces'

export function useDeleteStatusOptions(statusId: string) {
  const { slug } = useWorkspace()

  const { key } = useProject()

  const statusesQuery = useStatusesQuery(slug, key)
  const tasksQuery = useTasksQuery(slug, key)

  const { statuses, refetch: refetchStatuses } = statusesQuery
  const { tasks, refetch: refetchTasks } = tasksQuery

  const targets = (statuses ?? []).filter(({ id }) => id !== statusId)
  const taskCount = (tasks ?? []).filter((task) => task.statusId === statusId).length

  const isReady = statuses !== undefined && tasks !== undefined
  const isFailed =
    (statusesQuery.isError && statuses === undefined) ||
    (tasksQuery.isError && tasks === undefined)
  const isPending = !isFailed && !isReady

  const refetch = () => {
    void refetchStatuses()
    void refetchTasks()
  }

  return { targets, taskCount, isPending, isFailed, refetch }
}
