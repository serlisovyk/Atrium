import { Clock } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { ICON_STROKE_WIDTH, VisuallyHidden } from '@atrium/ui'
import { useIsTimerRunning } from '../../hooks'
import type { TaskTimerIconProps } from '../../types'
import styles from './task-timer-icon.module.css'

export function TaskTimerIcon({ taskId }: TaskTimerIconProps) {
  const { t } = useTranslation()

  const isRunning = useIsTimerRunning(taskId)

  if (!isRunning) return

  return (
    <span className={styles.icon} title={t('tasks.timer.running')}>
      <Clock
        className={styles.clock}
        strokeWidth={ICON_STROKE_WIDTH}
        aria-hidden="true"
      />
      <VisuallyHidden>{t('tasks.timer.running')}</VisuallyHidden>
    </span>
  )
}
