import { useQueryClient } from '@tanstack/react-query'
import { API_QUERY_KEYS } from '@shared/config'
import { useSocketEvents } from '@shared/realtime'
import { TIMER_SUBSCRIPTIONS } from '../../constants'

export function useTimerRealtime() {
  const queryClient = useQueryClient()

  useSocketEvents(TIMER_SUBSCRIPTIONS, () => {
    void queryClient.invalidateQueries({ queryKey: API_QUERY_KEYS.TIMER })
  })
}
