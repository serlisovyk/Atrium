import { useTranslation } from 'react-i18next'
import type { Timer } from '@atrium/shared'
import { useShowToast } from '@shared/toast'
import { useStopTimerMutation } from '../../queries'
import { useShowTimerToast } from '../use-show-timer-toast'

export function useStopTimer(timer: Timer) {
  const { task } = timer

  const { t } = useTranslation()

  const showToast = useShowToast()
  const showTimerToast = useShowTimerToast()

  const { stopTimer, isPending } = useStopTimerMutation(
    task.workspaceSlug,
    task.projectKey,
  )

  const stopAndTell = async () => {
    try {
      const { entry } = await stopTimer()

      showTimerToast(entry, task)
    } catch {
      showToast(t('tasks.timer.stopError'))
    }
  }

  const stop = () => {
    void stopAndTell()
  }

  return { isPending, stop }
}
