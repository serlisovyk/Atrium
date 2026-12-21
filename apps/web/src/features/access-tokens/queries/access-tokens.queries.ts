import { useInfiniteQuery, useMutation } from '@tanstack/react-query'
import type { CreateAccessTokenRequest } from '@atrium/shared'
import { API_QUERY_KEYS } from '@shared/config'
import { getNextPage } from '@shared/utils/get-next-page'
import { accessTokensService } from '../access-tokens-service'
import { ACCESS_TOKENS_FIRST_PAGE, ACCESS_TOKENS_PAGE_SIZE } from '../constants'

export function useAccessTokensQuery() {
  const {
    data,
    isPending,
    isError,
    hasNextPage: hasMore,
    isFetchingNextPage: isLoadingMore,
    fetchNextPage,
    refetch,
  } = useInfiniteQuery({
    queryKey: API_QUERY_KEYS.ACCESS_TOKENS,
    queryFn: ({ pageParam }) => {
      return accessTokensService.list({
        page: pageParam,
        pageSize: ACCESS_TOKENS_PAGE_SIZE,
      })
    },
    initialPageParam: ACCESS_TOKENS_FIRST_PAGE,
    getNextPageParam: getNextPage,
  })

  const tokens = data?.pages.flatMap((page) => page.accessTokens)

  const loadMore = () => {
    void fetchNextPage()
  }

  return { tokens, hasMore, isLoadingMore, isPending, isError, loadMore, refetch }
}

export function useCreateAccessTokenMutation() {
  const {
    mutateAsync: createAccessToken,
    data: created,
    isPending,
  } = useMutation({
    mutationFn: (request: CreateAccessTokenRequest) => {
      return accessTokensService.create(request)
    },
    gcTime: 0,
    meta: { invalidates: [API_QUERY_KEYS.ACCESS_TOKENS] },
  })

  return { createAccessToken, createdToken: created?.token, isPending }
}

export function useRevokeAccessTokenMutation() {
  const {
    mutate: revokeAccessToken,
    isPending,
    isError,
  } = useMutation({
    mutationFn: (tokenId: string) => accessTokensService.revoke(tokenId),
    meta: { invalidates: [API_QUERY_KEYS.ACCESS_TOKENS] },
  })

  return { revokeAccessToken, isPending, isError }
}
