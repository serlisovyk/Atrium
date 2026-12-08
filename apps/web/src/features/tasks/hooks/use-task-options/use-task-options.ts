import { WORKSPACE_ROLE } from '@atrium/shared'
import { useMembersQuery } from '@features/members'
import { useWorkspace } from '@features/workspaces'
import { useStatusesQuery } from '../../queries'

export function useTaskOptions(
  projectKey: string,
  currentAssigneeId?: string | null,
) {
  const { slug } = useWorkspace()

  const statusesQuery = useStatusesQuery(slug, projectKey)
  const membersQuery = useMembersQuery(slug)

  const { statuses, refetch: refetchStatuses } = statusesQuery
  const { members, refetch: refetchMembers } = membersQuery

  const assignees = (members ?? []).filter(
    ({ role, userId }) =>
      role !== WORKSPACE_ROLE.GUEST || userId === currentAssigneeId,
  )

  const isReady = statuses !== undefined && members !== undefined
  const isFailed =
    (statusesQuery.isError && statuses === undefined) ||
    (membersQuery.isError && members === undefined)
  const isPending = !isFailed && !isReady

  const refetch = () => {
    void refetchStatuses()
    void refetchMembers()
  }

  return { statuses: statuses ?? [], assignees, isPending, isFailed, refetch }
}
