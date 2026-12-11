import { useState } from 'react'
import { useWorkspace } from '@features/workspaces'
import { useMyTasksQuery } from '../../queries'
import { toMyTaskGroups } from '../../utils'

export function useMyTasks() {
  const { slug } = useWorkspace()

  const [now] = useState(() => new Date())

  const {
    myTasks,
    isPending,
    isError,
    refetch: refetchMyTasks,
  } = useMyTasksQuery(slug)

  const groups = toMyTaskGroups(myTasks ?? [], now)

  const isFailed = isError && myTasks === undefined
  const isEmpty = myTasks?.length === 0

  const refetch = () => {
    void refetchMyTasks()
  }

  return { groups, isPending, isFailed, isEmpty, refetch }
}
