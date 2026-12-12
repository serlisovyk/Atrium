import { useTimerQuery } from '../../queries'
import { useTimerRealtime } from '../use-timer-realtime'

export function useTimerChip() {
  useTimerRealtime()

  const { timer } = useTimerQuery()

  return { timer }
}
