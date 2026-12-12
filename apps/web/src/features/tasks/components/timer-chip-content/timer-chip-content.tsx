import { Link } from '@tanstack/react-router'
import { Clock } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { ICON_STROKE_WIDTH } from '@atrium/ui'
import { ROUTES } from '@shared/config'
import { useTimerElapsed } from '../../hooks'
import type { TimerChipContentProps } from '../../types'
import { TimerStopButton } from '../timer-stop-button'
import styles from './timer-chip-content.module.css'

export function TimerChipContent({ timer }: TimerChipContentProps) {
  const { startedAt, task } = timer
  const { title, number, projectKey, workspaceSlug } = task

  const { t } = useTranslation()

  const elapsed = useTimerElapsed(startedAt)

  const key = `${projectKey}-${number}`

  return (
    <div className={styles.chip}>
      <Link
        to={ROUTES.TASK}
        params={{ slug: workspaceSlug, key: projectKey, number: String(number) }}
        className={styles.link}
        aria-label={t('tasks.timer.chip', { key })}
        title={`${key} · ${title}`}
      >
        <Clock
          className={styles.icon}
          strokeWidth={ICON_STROKE_WIDTH}
          aria-hidden="true"
        />
        <span className={styles.key}>{key}</span>
        <time className={styles.elapsed}>{elapsed}</time>
      </Link>
      <TimerStopButton
        timer={timer}
        label={t('tasks.timer.stop')}
        className={styles.stop}
      />
    </div>
  )
}
