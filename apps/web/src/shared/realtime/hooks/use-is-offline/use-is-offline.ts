import { useRealtimeStore } from '../../realtime-store'

export function useIsOffline() {
  return useRealtimeStore((state) => state.isOffline)
}
