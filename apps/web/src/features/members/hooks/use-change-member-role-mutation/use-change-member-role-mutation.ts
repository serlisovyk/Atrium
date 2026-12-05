import { useMutation, useQueryClient } from '@tanstack/react-query'
import { membersQueryOptions } from '../../members-query'
import { membersService } from '../../members-service'
import type { ChangeMemberRoleVariables } from '../../types'

export function useChangeMemberRoleMutation(slug: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ userId, role }: ChangeMemberRoleVariables) => {
      return membersService.changeRole(slug, userId, { role })
    },
    onSuccess: () => {
      return queryClient.invalidateQueries({
        queryKey: membersQueryOptions(slug).queryKey,
      })
    },
  })
}
