import { useTranslation } from 'react-i18next'
import { useTaskTimerButton } from '../../hooks'
import type { TaskTimeProps } from '../../types'
import { TimerStartButton } from '../timer-start-button'
import { TimerStopButton } from '../timer-stop-button'

export function TaskTimerButton(props: TaskTimeProps) {
  const { task, projectKey } = props

  const { t } = useTranslation()

  const { canLog, runningTimer } = useTaskTimerButton(props)

  if (!canLog) return

  if (runningTimer) {
    return <TimerStopButton timer={runningTimer} label={t('tasks.timer.stopTask')} />
  }

  return <TimerStartButton task={task} projectKey={projectKey} />
}
