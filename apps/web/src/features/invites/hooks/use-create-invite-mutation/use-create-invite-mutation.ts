import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { CreateInviteRequest } from '@atrium/shared'
import { invitesQueryOptions } from '../../invites-query'
import { invitesService } from '../../invites-service'

export function useCreateInviteMutation(slug: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (request: CreateInviteRequest) => {
      return invitesService.create(slug, request)
    },
    onSuccess: () => {
      return queryClient.invalidateQueries({
        queryKey: invitesQueryOptions(slug).queryKey,
      })
    },
  })
}
