import { useState } from 'react'
import { useCanCreateTask } from '@features/tasks'
import { useMembersQuery } from '@features/members'
import { useWorkspace } from '@features/workspaces'
import { useBoardQuery } from '../../queries'
import { groupBoard } from '../../utils'

export function useBoard(projectKey: string, isArchived: boolean) {
  const { slug } = useWorkspace()

  const boardQuery = useBoardQuery(slug, projectKey)
  const membersQuery = useMembersQuery(slug)

  const canCreateTask = useCanCreateTask()

  const [now] = useState(() => new Date())

  const { board, refetch: refetchBoard } = boardQuery
  const { members, refetch: refetchMembers } = membersQuery

  const isFailed = boardQuery.isError && board === undefined
  const isPending = !isFailed && board === undefined

  const columns = board
    ? groupBoard(board.statuses, board.tasks, members ?? [], now)
    : []

  const refetch = () => {
    void refetchBoard()
    void refetchMembers()
  }

  const canCreate = canCreateTask && !isArchived

  return { columns, canCreate, isPending, isFailed, refetch }
}
