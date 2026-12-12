import { useTimerQuery } from '../../queries'

export function useIsTimerRunning(taskId: string) {
  const { timer } = useTimerQuery()

  return timer?.task.id === taskId
}
