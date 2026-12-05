import type { MemberRole } from '@atrium/shared'
import { useChangeMemberRoleMutation } from '../use-change-member-role-mutation'
import { useRemoveMemberMutation } from '../use-remove-member-mutation'

export function useMemberActions(slug: string) {
  const changeRoleMutation = useChangeMemberRoleMutation(slug)
  const removeMutation = useRemoveMemberMutation(slug)

  const isFailed = changeRoleMutation.isError || removeMutation.isError

  const changeRole = (userId: string, role: MemberRole) => {
    changeRoleMutation.mutate({ userId, role })
  }

  const removeMember = (userId: string) => removeMutation.mutate(userId)

  return { isFailed, changeRole, removeMember }
}
