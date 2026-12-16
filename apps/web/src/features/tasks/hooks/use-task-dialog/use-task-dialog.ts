import { getRouteApi } from '@tanstack/react-router'
import { useTasksQuery } from '../../queries'
import { findTask } from '../../utils'
import { useCloseTaskDialog } from '../use-close-task-dialog'
import { useRecordRecentTask } from '../use-record-recent-task'

const taskRoute = getRouteApi(
  '/_shell/workspaces/$slug/projects/$key/_project/tasks/$number',
)

export function useTaskDialog() {
  const { slug, key, number } = taskRoute.useParams()

  const { tasks, isError, refetch } = useTasksQuery(slug, key)

  const close = useCloseTaskDialog()

  const task = tasks && findTask(tasks, number)
  const parent = tasks?.find(({ id }) => id === task?.parentId)

  useRecordRecentTask({
    workspaceSlug: slug,
    projectKey: key,
    number: task?.number,
    title: task?.title,
  })

  const isFailed = isError && tasks === undefined
  const isPending = !isFailed && tasks === undefined

  const retry = () => {
    void refetch()
  }

  return { task, parent, projectKey: key, isPending, isFailed, retry, close }
}
