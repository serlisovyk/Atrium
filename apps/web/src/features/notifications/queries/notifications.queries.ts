import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import type {
  NotificationPreferencesResponse,
  UpdateNotificationPreferencesRequest,
} from '@atrium/shared'
import { API_QUERY_KEYS } from '@shared/config'
import { NOTIFICATIONS_FIRST_PAGE } from '../constants'
import { notificationsService } from '../notifications-service'
import type { SaveNotificationPreferencesContext } from '../types'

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

export function useNotificationPreferencesQuery() {
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: API_QUERY_KEYS.NOTIFICATION_PREFERENCES,
    queryFn: () => notificationsService.preferences(),
  })

  return { preferences: data?.items, isPending, isError, refetch }
}

export function useSaveNotificationPreferencesMutation() {
  const queryClient = useQueryClient()

  const { mutate: savePreferences } = useMutation({
    mutationFn: (request: UpdateNotificationPreferencesRequest) => {
      return notificationsService.savePreferences(request)
    },
    onMutate: async (request): Promise<SaveNotificationPreferencesContext> => {
      await queryClient.cancelQueries({
        queryKey: API_QUERY_KEYS.NOTIFICATION_PREFERENCES,
        exact: true,
      })

      const previousPreferences =
        queryClient.getQueryData<NotificationPreferencesResponse>(
          API_QUERY_KEYS.NOTIFICATION_PREFERENCES,
        )

      queryClient.setQueryData<NotificationPreferencesResponse>(
        API_QUERY_KEYS.NOTIFICATION_PREFERENCES,
        request,
      )

      return { previousPreferences }
    },
    onError: (_error, _request, context) => {
      queryClient.setQueryData<NotificationPreferencesResponse>(
        API_QUERY_KEYS.NOTIFICATION_PREFERENCES,
        context?.previousPreferences,
      )
    },
    meta: { invalidates: [API_QUERY_KEYS.NOTIFICATION_PREFERENCES] },
  })

  return { savePreferences }
}
