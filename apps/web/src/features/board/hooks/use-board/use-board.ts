import { useState } from 'react'
import type { Task } from '@atrium/shared'
import { useSessionQuery } from '@features/auth'
import { useLabelsQuery } from '@features/labels'
import { getTaskAccess, useCanCreateTask } from '@features/tasks'
import { useMembersQuery } from '@features/members'
import { MANAGER_ROLES, useWorkspace } from '@features/workspaces'
import { useBoardQuery } from '../../queries'

export function useBoard(projectKey: string, isArchived: boolean) {
  const { slug, role } = useWorkspace()

  const { user } = useSessionQuery()

  const boardQuery = useBoardQuery(slug, projectKey)
  const membersQuery = useMembersQuery(slug)
  const { labels } = useLabelsQuery(slug, projectKey)

  const canCreateTask = useCanCreateTask()

  const [now] = useState(() => new Date())

  const { board, refetch: refetchBoard } = boardQuery
  const { members, refetch: refetchMembers } = membersQuery

  const isFailed = boardQuery.isError && board === undefined
  const isPending = !isFailed && board === undefined

  const statuses = board?.statuses ?? []
  const tasks = board?.tasks ?? []

  const refetch = () => {
    void refetchBoard()
    void refetchMembers()
  }

  const canCreate = canCreateTask && !isArchived

  const canReorder = MANAGER_ROLES.includes(role) && !isArchived

  const canMoveCard = (task: Task) => {
    return getTaskAccess(role, user?.id, task, isArchived).canChangeStatus
  }

  return {
    statuses,
    tasks,
    members: members ?? [],
    labels: labels ?? [],
    now,
    canCreate,
    canReorder,
    canMoveCard,
    isPending,
    isFailed,
    refetch,
  }
}
