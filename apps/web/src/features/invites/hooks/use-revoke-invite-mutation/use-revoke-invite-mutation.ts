import { useMutation, useQueryClient } from '@tanstack/react-query'
import { invitesQueryOptions } from '../../invites-query'
import { invitesService } from '../../invites-service'

export function useRevokeInviteMutation(slug: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (inviteId: string) => invitesService.revoke(slug, inviteId),
    onSuccess: () => {
      return queryClient.invalidateQueries({
        queryKey: invitesQueryOptions(slug).queryKey,
      })
    },
  })
}
