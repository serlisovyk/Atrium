import {
  queryOptions,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { ERROR_CODE, type CreateInviteRequest } from '@atrium/shared'
import { parseApiError } from '@shared/api'
import { API_QUERY_KEYS } from '@shared/config'
import { getNextPage } from '@shared/utils/get-next-page'
import { INVITES_FIRST_PAGE } from '../constants'
import { invitesService } from '../invites-service'

export function invitePreviewQueryOptions(token: string) {
  return queryOptions({
    queryKey: API_QUERY_KEYS.inviteLink(token),
    queryFn: () => invitesService.preview(token),
  })
}

export function useInvitesQuery(slug: string, isEnabled = true) {
  const {
    data,
    isPending,
    isError,
    hasNextPage: hasMore,
    isFetchingNextPage: isLoadingMore,
    fetchNextPage,
    refetch,
  } = useInfiniteQuery({
    queryKey: API_QUERY_KEYS.invites(slug),
    queryFn: ({ pageParam }) => invitesService.list(slug, pageParam),
    initialPageParam: INVITES_FIRST_PAGE,
    getNextPageParam: getNextPage,
    enabled: isEnabled,
  })

  const invites = data?.pages.flatMap((page) => page.invites)

  const total = data?.pages.at(-1)?.total

  const loadMore = () => {
    void fetchNextPage()
  }

  return {
    invites,
    total,
    hasMore,
    isLoadingMore,
    isPending,
    isError,
    loadMore,
    refetch,
  }
}

export function useCreateInviteMutation(slug: string) {
  const {
    mutateAsync: createInvite,
    data: createdInvite,
    isPending,
  } = useMutation({
    mutationFn: (request: CreateInviteRequest) => {
      return invitesService.create(slug, request)
    },
    meta: { invalidates: [API_QUERY_KEYS.invites(slug)] },
  })

  return { createInvite, createdInvite, isPending }
}

export function useRevokeInviteMutation(slug: string) {
  const {
    mutate: revokeInvite,
    isPending,
    isError,
  } = useMutation({
    mutationFn: (inviteId: string) => invitesService.revoke(slug, inviteId),
    meta: { invalidates: [API_QUERY_KEYS.invites(slug)] },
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
    error,
  } = useMutation({
    mutationFn: () => invitesService.accept(token),
    meta: { invalidates: [API_QUERY_KEYS.WORKSPACES] },
    onError: (error) => {
      if (parseApiError(error).code !== ERROR_CODE.NOT_FOUND) return

      return queryClient.invalidateQueries({
        queryKey: API_QUERY_KEYS.inviteLink(token),
      })
    },
  })

  const isFull =
    isError && parseApiError(error).code === ERROR_CODE.WORKSPACE_MEMBERS_LIMIT

  return { acceptInvite, isPending, isError, isFull }
}
