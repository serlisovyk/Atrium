import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { CreateInviteRequest } from '@atrium/shared'
import { invitesQueryOptions } from '../../invites-query'
import { invitesService } from '../../invites-service'

export function useCreateInviteMutation(slug: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (request: CreateInviteRequest) =>
      invitesService.create(slug, request),
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: invitesQueryOptions(slug).queryKey,
      }),
  })
}
