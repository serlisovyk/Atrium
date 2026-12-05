import { MANAGEABLE_ROLES, MEMBER_ROLES } from '@atrium/shared'
import { useWorkspace } from '@features/workspaces'

export function useInviteRoles() {
  const { role } = useWorkspace()

  return MEMBER_ROLES.filter((memberRole) =>
    MANAGEABLE_ROLES[role].includes(memberRole),
  )
}
