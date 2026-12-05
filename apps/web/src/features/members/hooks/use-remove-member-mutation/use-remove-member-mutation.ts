import { useMutation, useQueryClient } from '@tanstack/react-query'
import { membersQueryOptions } from '../../members-query'
import { membersService } from '../../members-service'

export function useRemoveMemberMutation(slug: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (userId: string) => membersService.remove(slug, userId),
    onSuccess: () => {
      return queryClient.invalidateQueries({
        queryKey: membersQueryOptions(slug).queryKey,
      })
    },
  })
}
