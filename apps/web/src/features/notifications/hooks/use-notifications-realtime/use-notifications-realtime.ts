import { useQueryClient } from '@tanstack/react-query'
import { API_QUERY_KEYS } from '@shared/config'
import { useSocketEvents } from '@shared/realtime'
import { NOTIFICATION_SUBSCRIPTIONS } from '../../constants'

export function useNotificationsRealtime() {
  const queryClient = useQueryClient()

  useSocketEvents(NOTIFICATION_SUBSCRIPTIONS, () => {
    void queryClient.invalidateQueries({ queryKey: API_QUERY_KEYS.NOTIFICATIONS })
  })
}
