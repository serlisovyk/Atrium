import { useMutation, useQueryClient } from '@tanstack/react-query'
import { membersQueryOptions } from '../../members-query'
import { membersService } from '../../members-service'
import type { ChangeMemberRoleVariables } from '../../types'

export function useChangeMemberRoleMutation(slug: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ userId, role }: ChangeMemberRoleVariables) =>
      membersService.changeRole(slug, userId, { role }),
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: membersQueryOptions(slug).queryKey,
      }),
  })
}
