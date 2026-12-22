import { Eye, EyeOff } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button, ICON_STROKE_WIDTH } from '@atrium/ui'
import { useWatchTask } from '../../hooks'
import type { WatchTaskButtonProps } from '../../types'
import styles from './watch-task-button.module.css'

export function WatchTaskButton({ task, projectKey }: WatchTaskButtonProps) {
  const { t } = useTranslation()

  const { setWatching } = useWatchTask(projectKey)

  const { isWatching, watcherCount } = task

  const action = isWatching ? t('watching.unwatch') : t('watching.watch')

  const label =
    watcherCount === 0
      ? action
      : t('watching.named', { action, count: watcherCount })

  const Icon = isWatching ? Eye : EyeOff

  return (
    <Button
      variant="ghost"
      className={styles.button}
      aria-label={label}
      aria-pressed={isWatching}
      onClick={() => setWatching(task.number, !isWatching)}
    >
      <Icon
        className={styles.icon}
        strokeWidth={ICON_STROKE_WIDTH}
        aria-hidden="true"
      />
      <span className={styles.text}>{action}</span>{' '}
      {watcherCount > 0 && (
        <span className={styles.count} aria-hidden="true">
          {watcherCount}
        </span>
      )}
    </Button>
  )
}
