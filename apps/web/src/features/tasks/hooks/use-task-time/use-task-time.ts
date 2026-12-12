import { useWorkspace } from '@features/workspaces'
import { useTimeEntriesQuery } from '../../queries'
import type { TaskTimeProps } from '../../types'

export function useTaskTime(props: TaskTimeProps) {
  const { task, projectKey } = props

  const { slug } = useWorkspace()

  const { entries, isError, refetch } = useTimeEntriesQuery(
    slug,
    projectKey,
    task.number,
  )

  const isFailed = isError && entries === undefined
  const isPending = !isFailed && entries === undefined

  const retry = () => {
    void refetch()
  }

  return { entries, isPending, isFailed, retry }
}
