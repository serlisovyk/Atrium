import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { CreateInviteRequest } from '@atrium/shared'
import { API_QUERY_KEYS } from '@shared/config'
import { invitesService } from '../invites-service'

export function useInvitesQuery(slug: string) {
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: API_QUERY_KEYS.invites(slug),
    queryFn: () => invitesService.list(slug),
  })

  return { invites: data?.invites, isLoading: isPending, isError, refetch }
}

export function useCreateInviteMutation(slug: string) {
  const queryClient = useQueryClient()

  const { mutateAsync, data, isPending } = useMutation({
    mutationFn: (request: CreateInviteRequest) => {
      return invitesService.create(slug, request)
    },
    onSuccess: () => {
      return queryClient.invalidateQueries({
        queryKey: API_QUERY_KEYS.invites(slug),
      })
    },
  })

  return { createInvite: mutateAsync, createdInvite: data, isLoading: isPending }
}

export function useRevokeInviteMutation(slug: string) {
  const queryClient = useQueryClient()

  const { mutate, isPending, isError } = useMutation({
    mutationFn: (inviteId: string) => invitesService.revoke(slug, inviteId),
    onSuccess: () => {
      return queryClient.invalidateQueries({
        queryKey: API_QUERY_KEYS.invites(slug),
      })
    },
  })

  return { revokeInvite: mutate, isLoading: isPending, isError }
}
