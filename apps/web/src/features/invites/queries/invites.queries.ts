import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { ERROR_CODE, type CreateInviteRequest } from '@atrium/shared'
import { parseApiError } from '@shared/api'
import { API_QUERY_KEYS } from '@shared/config'
import { invitesService } from '../invites-service'

export function invitePreviewQueryOptions(token: string) {
  return queryOptions({
    queryKey: API_QUERY_KEYS.inviteLink(token),
    queryFn: () => invitesService.preview(token),
    retry: false,
  })
}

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

export function useInvitePreviewQuery(token: string) {
  const {
    data: invite,
    error,
    isPending,
    isError: hasFailed,
    refetch,
  } = useQuery(invitePreviewQueryOptions(token))

  const isInvalid = hasFailed && parseApiError(error).code === ERROR_CODE.NOT_FOUND

  const isError = hasFailed && !isInvalid

  return { invite, isPending, isInvalid, isError, refetch }
}

export function useAcceptInviteMutation(token: string) {
  const queryClient = useQueryClient()

  const {
    mutate: acceptInvite,
    isPending,
    isError,
  } = useMutation({
    mutationFn: () => invitesService.accept(token),
    onSuccess: () => {
      return queryClient.invalidateQueries({
        queryKey: API_QUERY_KEYS.WORKSPACES,
      })
    },
    onError: (error) => {
      if (parseApiError(error).code !== ERROR_CODE.NOT_FOUND) return

      return queryClient.invalidateQueries({
        queryKey: API_QUERY_KEYS.inviteLink(token),
      })
    },
  })

  return { acceptInvite, isPending, isError }
}
