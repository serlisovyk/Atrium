import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { CreateInviteRequest } from '@atrium/shared'
import { API_QUERY_KEYS } from '@shared/config'
import { invitesService } from '../invites-service'

export function useInvitesQuery(slug: string) {
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: API_QUERY_KEYS.invites(slug),
    queryFn: () => invitesService.list(slug),
  })

  return { invites: data?.invites, isPending, isError, refetch }
}

export function useCreateInviteMutation(slug: string) {
  const queryClient = useQueryClient()

  const {
    mutateAsync: createInvite,
    data: createdInvite,
    isPending,
  } = useMutation({
    mutationFn: (request: CreateInviteRequest) => {
      return invitesService.create(slug, request)
    },
    onSuccess: () => {
      return queryClient.invalidateQueries({
        queryKey: API_QUERY_KEYS.invites(slug),
      })
    },
  })

  return { createInvite, createdInvite, isPending }
}

export function useRevokeInviteMutation(slug: string) {
  const queryClient = useQueryClient()

  const {
    mutate: revokeInvite,
    isPending,
    isError,
  } = useMutation({
    mutationFn: (inviteId: string) => invitesService.revoke(slug, inviteId),
    onSuccess: () => {
      return queryClient.invalidateQueries({
        queryKey: API_QUERY_KEYS.invites(slug),
      })
    },
  })

  return { revokeInvite, isPending, isError }
}
