import { useTranslation } from 'react-i18next'
import { useShowToast } from '@shared/toast'
import { getLocalDate } from '@shared/utils/get-local-date'
import { useWorkspace } from '@features/workspaces'
import { useStartTimerMutation, useTimerQuery } from '../../queries'
import type { TimerStartButtonProps } from '../../types'
import { useShowTimerToast } from '../use-show-timer-toast'

export function useStartTimer(props: TimerStartButtonProps) {
  const { task, projectKey } = props

  const { t } = useTranslation()

  const { slug } = useWorkspace()

  const showToast = useShowToast()
  const showTimerToast = useShowTimerToast()

  const { timer: previous } = useTimerQuery()

  const { startTimer, isPending } = useStartTimerMutation(
    slug,
    projectKey,
    task.number,
  )

  const startAndTell = async () => {
    try {
      const { entry } = await startTimer({ date: getLocalDate(new Date()) })

      if (previous && previous.task.id !== task.id) {
        showTimerToast(entry, previous.task)
      } else if (entry) {
        showTimerToast(entry, undefined)
      }
    } catch {
      showToast(t('tasks.timer.startError'))
    }
  }

  const start = () => {
    void startAndTell()
  }

  return { isPending, start }
}
