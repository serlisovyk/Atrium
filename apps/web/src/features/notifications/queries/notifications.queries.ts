import { useInfiniteQuery, useMutation, useQuery } from '@tanstack/react-query'
import { API_QUERY_KEYS } from '@shared/config'
import { NOTIFICATIONS_FIRST_PAGE } from '../constants'
import { notificationsService } from '../notifications-service'

export function useUnreadCountQuery() {
  const { data, isPending, isError } = useQuery({
    queryKey: API_QUERY_KEYS.NOTIFICATIONS_UNREAD_COUNT,
    queryFn: () => notificationsService.unreadCount(),
  })

  return { count: data?.count, isPending, isError }
}

export function useNotificationsQuery() {
  const {
    data,
    isPending,
    isError,
    hasNextPage: hasMore,
    isFetchingNextPage: isLoadingMore,
    fetchNextPage,
    refetch,
  } = useInfiniteQuery({
    queryKey: API_QUERY_KEYS.NOTIFICATIONS_LIST,
    queryFn: ({ pageParam }) => notificationsService.list(pageParam),
    initialPageParam: NOTIFICATIONS_FIRST_PAGE,
    getNextPageParam: ({ nextCursor }) => nextCursor ?? undefined,
  })

  const notifications = data?.pages.flatMap((page) => page.items)

  const loadMore = () => {
    void fetchNextPage()
  }

  return {
    notifications,
    hasMore,
    isLoadingMore,
    isPending,
    isError,
    loadMore,
    refetch,
  }
}

export function useMarkNotificationReadMutation() {
  const { mutate: markRead } = useMutation({
    mutationFn: (notificationId: string) => {
      return notificationsService.markRead(notificationId)
    },
    meta: { invalidates: [API_QUERY_KEYS.NOTIFICATIONS] },
  })

  return { markRead }
}

export function useMarkAllNotificationsReadMutation() {
  const {
    mutate: markAllRead,
    isPending,
    isError,
  } = useMutation({
    mutationFn: () => notificationsService.markAllRead(),
    meta: { invalidates: [API_QUERY_KEYS.NOTIFICATIONS] },
  })

  return { markAllRead, isPending, isError }
}
