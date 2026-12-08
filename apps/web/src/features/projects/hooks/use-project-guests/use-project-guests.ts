import { WORKSPACE_ROLE } from '@atrium/shared'
import { useMembersQuery } from '@features/members'
import { useWorkspace } from '@features/workspaces'
import { useProjectGuestsQuery } from '../../queries'
import { useProject } from '../use-project'

export function useProjectGuests() {
  const { slug } = useWorkspace()

  const { key } = useProject()

  const guestsQuery = useProjectGuestsQuery(slug, key)
  const membersQuery = useMembersQuery(slug)

  const { guests, refetch: refetchGuests } = guestsQuery
  const { members, refetch: refetchMembers } = membersQuery

  const workspaceGuests = (members ?? []).filter(
    ({ role }) => role === WORKSPACE_ROLE.GUEST,
  )
  const availableGuests = workspaceGuests.filter(
    ({ userId }) => !guests?.some((guest) => guest.userId === userId),
  )

  const hasWorkspaceGuests = workspaceGuests.length > 0
  const isReady = guests !== undefined && members !== undefined
  const isFailed =
    (guestsQuery.isError && guests === undefined) ||
    (membersQuery.isError && members === undefined)
  const isPending = !isFailed && !isReady

  const refetch = () => {
    void refetchGuests()
    void refetchMembers()
  }

  return {
    guests: guests ?? [],
    availableGuests,
    hasWorkspaceGuests,
    isReady,
    isPending,
    isFailed,
    refetch,
  }
}
